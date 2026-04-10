import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, User } from '$lib/types';

const petsPath = 'static/data/pets.json';
const usersPath = 'static/data/users.json';

export const POST: RequestHandler = async ({ params, request }) => {
    const petId = params.id;
    const { userId } = await request.json();

    if (!petId || !userId) {
        return new Response('Missing required data', { status: 400 });
    }

    try {
        // Read pets and users data
        const [petsData, usersData] = await Promise.all([
            readFile(petsPath, 'utf-8'),
            readFile(usersPath, 'utf-8')
        ]);

        const pets: Pet[] = JSON.parse(petsData);
        const users: User[] = JSON.parse(usersData);

        // Find pet and user
        const petIndex = pets.findIndex(p => p.id === petId);
        const userIndex = users.findIndex(u => u.id === userId);

        if (petIndex === -1) {
            return new Response('Pet not found', { status: 404 });
        }
        if (userIndex === -1) {
            return new Response('User not found', { status: 404 });
        }

        const pet = pets[petIndex];
        const user = users[userIndex];

        if (pet.adoptedBy !== userId) {
            return new Response('Not your pet', { status: 403 });
        }

        // Check if user has treats
        if (!user.inventory.treat || user.inventory.treat <= 0) {
            return new Response('No treats in inventory', { status: 400 });
        }

        // Update pet stats and user inventory
        pet.happiness = Math.min(100, pet.happiness + 15);
        pet.hunger = Math.min(100, pet.hunger + 15);
        user.inventory.treat--;

        // Save changes
        pets[petIndex] = pet;
        users[userIndex] = user;
        await Promise.all([
            writeFile(petsPath, JSON.stringify(pets, null, 2)),
            writeFile(usersPath, JSON.stringify(users, null, 2))
        ]);

        return json({ pet, user });

    } catch (error) {
        console.error('Treat error:', error);
        return new Response('Server error', { status: 500 });
    }
};
