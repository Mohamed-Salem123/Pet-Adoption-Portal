import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet } from '$lib/types';

const petsPath = 'static/data/pets.json';

export const DELETE: RequestHandler = async ({ params }) => {
    const petId = params.id;

    if (!petId) {
        return json({ error: 'Pet ID is required' }, { status: 400 });
    }

    try {
        // Read current pets
        const petsData = await readFile(petsPath, 'utf-8');
        const pets: Pet[] = JSON.parse(petsData);

        const petIndex = pets.findIndex(pet => pet.id === petId);
        if (petIndex === -1) {
            return json({ error: 'Pet not found' }, { status: 404 });
        }

        // Remove the pet
        const deletedPet = pets.splice(petIndex, 1)[0];
        await writeFile(petsPath, JSON.stringify(pets, null, 2));

        return json({ 
            success: true,
            message: deletedPet.adoptedBy ? 'Adopted pet deleted successfully' : 'Pet deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting pet:', error);
        return json({ error: 'Server error' }, { status: 500 });
    }
};
