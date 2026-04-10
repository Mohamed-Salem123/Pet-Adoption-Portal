import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, PetType } from '$lib/types';

const petTypesPath = 'static/data/pet-types.json';
const petsPath = 'static/data/pets.json';

export const DELETE: RequestHandler = async ({ params }) => {
    const typeId = params.id;

    if (!typeId) {
        return json({ error: 'Pet type ID is required' }, { status: 400 });
    }

    try {
        // Read current pet types
        const petTypesData = await readFile(petTypesPath, 'utf-8');
        const petTypes: PetType[] = JSON.parse(petTypesData);

        const typeIndex = petTypes.findIndex(type => type.id === typeId);
        if (typeIndex === -1) {
            return json({ error: 'Pet type not found' }, { status: 404 });
        }

        // Check if any pets are using this type
        const petsData = await readFile(petsPath, 'utf-8');
        const pets: Pet[] = JSON.parse(petsData);
        const petsUsingType = pets.filter(pet => pet.typeId === typeId);

        // If there are pets using this type, check if we have another type to move them to
        if (petsUsingType.length > 0) {
            // Find a default type to reassign pets to
            const defaultType = petTypes.find(t => t.id !== typeId);
            if (!defaultType) {
                return json({ error: 'Cannot delete the last pet type while pets exist' }, { status: 400 });
            }

            // Update pets to use the default type
            for (let pet of pets) {
                if (pet.typeId === typeId) {
                    pet.typeId = defaultType.id;
                }
            }

            // Remove the pet type and save all changes
            petTypes.splice(typeIndex, 1);
            await Promise.all([
                writeFile(petTypesPath, JSON.stringify(petTypes, null, 2)),
                writeFile(petsPath, JSON.stringify(pets, null, 2))
            ]);

            return json({ 
                success: true,
                message: `Pet type deleted. ${petsUsingType.length} pets reassigned to ${defaultType.name}.`
            });
        } else {
            // No pets using this type, just delete it
            petTypes.splice(typeIndex, 1);
            await writeFile(petTypesPath, JSON.stringify(petTypes, null, 2));

            return json({ 
                success: true,
                message: 'Pet type deleted successfully.'
            });
        }
    } catch (error) {
        console.error('Error deleting pet type:', error);
        return json({ error: 'Server error' }, { status: 500 });
    }
};
