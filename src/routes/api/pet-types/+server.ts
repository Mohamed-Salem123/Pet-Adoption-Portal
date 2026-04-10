import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { PetType } from '$lib/types';
import { DEFAULT_PET_TYPES } from '$lib/types';

const petTypesPath = 'static/data/pet-types.json';

// Initialize pet types if they don't exist
async function initializePetTypes() {
    try {
        await readFile(petTypesPath, 'utf-8');
    } catch {
        await writeFile(petTypesPath, JSON.stringify(DEFAULT_PET_TYPES, null, 2));
    }
}

// Initialize on server start
initializePetTypes();

export const GET: RequestHandler = async () => {
    try {
        const data = await readFile(petTypesPath, 'utf-8');
        const petTypes: PetType[] = JSON.parse(data);
        return json(petTypes);
    } catch (error) {
        console.error('Error reading pet types:', error);
        return json({ error: 'Server error' }, { status: 500 });
    }
};

export const POST: RequestHandler = async ({ request }) => {
    const data = await request.json();
    const { id, name, icon } = data;

    if (!id || !name) {
        return json({ error: 'ID and name are required' }, { status: 400 });
    }

    try {
        const petTypesData = await readFile(petTypesPath, 'utf-8');
        const petTypes: PetType[] = JSON.parse(petTypesData);

        // Check if type already exists
        if (petTypes.some(type => type.id === id || type.name.toLowerCase() === name.toLowerCase())) {
            return json({ error: 'Pet type already exists' }, { status: 400 });
        }

        const newPetType: PetType = {
            id,
            name,
            ...(icon && { icon }) // Only add icon if it's provided
        };

        petTypes.push(newPetType);
        await writeFile(petTypesPath, JSON.stringify(petTypes, null, 2));

        return json(newPetType, { status: 201 });
    } catch (error) {
        console.error('Error creating pet type:', error);
        return json({ error: 'Server error' }, { status: 500 });
    }
};
