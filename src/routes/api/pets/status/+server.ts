import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet } from '$lib/types';

const petsPath = 'static/data/pets.json';

export const POST: RequestHandler = async ({ request }) => {
    try {
        // Get updated pets from the request
        const { pets: updatedPets } = await request.json();
        
        if (!updatedPets || !Array.isArray(updatedPets)) {
            return new Response('Invalid pet data', { status: 400 });
        }
        
        // Read the current pets data
        const petsData = await readFile(petsPath, 'utf-8');
        const existingPets: Pet[] = JSON.parse(petsData);
        
        // Create a map of existing pets for quick lookup
        const petMap = new Map(existingPets.map(pet => [pet.id, pet]));
        
        // Update each pet in the map
        for (const updatedPet of updatedPets) {
            if (petMap.has(updatedPet.id)) {
                const existingPet = petMap.get(updatedPet.id);
                
                // Safety check - shouldn't happen but TypeScript needs this
                if (!existingPet) continue;
                
                // Update the hunger and happiness values, ensuring they stay within bounds
                existingPet.hunger = Math.max(0, Math.min(100, updatedPet.hunger));
                existingPet.happiness = Math.max(0, Math.min(100, updatedPet.happiness));
                
                // Make sure adoptedBy and ownerId are consistent
                if (updatedPet.ownerId && !existingPet.adoptedBy) {
                    existingPet.adoptedBy = updatedPet.ownerId;
                }
                if (updatedPet.adoptedBy && !existingPet.ownerId) {
                    existingPet.ownerId = updatedPet.adoptedBy;
                }
                
                // Update the pet in the map
                petMap.set(updatedPet.id, existingPet);
            }
        }
        
        // Convert map back to array
        const updatedPetsArray = Array.from(petMap.values());
        
        // Save the updated pets
        await writeFile(petsPath, JSON.stringify(updatedPetsArray, null, 2));
        
        return json({ success: true });
    } catch (error) {
        console.error('Error updating pet status:', error);
        return new Response('Server error', { status: 500 });
    }
};
