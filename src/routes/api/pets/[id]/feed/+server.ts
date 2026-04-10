import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, User } from '$lib/types';

const petsPath = 'static/data/pets.json';
const usersPath = 'static/data/users.json';
const logsPath = 'static/data/logs.json';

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
        const user = users.find(u => u.id === userId);

        if (petIndex === -1) {
            return new Response('Pet not found', { status: 404 });
        }
        if (!user) {
            return new Response('User not found', { status: 404 });
        }

        const pet = pets[petIndex];
        if (pet.adoptedBy !== userId) {
            return new Response('Not your pet', { status: 403 });
        }

        // Check if user has food
        if (!user.inventory.food || user.inventory.food <= 0) {
            return new Response('No food in inventory', { status: 400 });
        }

        // No money cost for feeding now

        // Update pet hunger and user inventory
        pet.hunger = Math.max(0, Math.min(100, pet.hunger - 20));
        user.inventory.food--;

        // No longer deducting coins

        // Update happiness based on hunger
        if (pet.hunger >= 80) {
            pet.happiness = Math.min(100, pet.happiness + 10);
        }

        // Log the action
        const logsData = await readFile(logsPath, 'utf-8');
        const logs = JSON.parse(logsData);
        logs.push({
            id: crypto.randomUUID(),
            userId: user.id,
            userName: user.name,
            action: 'fed',
            petName: pet.name,
            cost: 0,
            timestamp: new Date().toISOString()
        });

        // Save changes
        await Promise.all([
            writeFile(petsPath, JSON.stringify(pets, null, 2)),
            writeFile(usersPath, JSON.stringify(users, null, 2)),
            writeFile(logsPath, JSON.stringify(logs, null, 2))
        ]);

        return json({ pet, user });

    } catch (error) {
        console.error('Feed error:', error);
        return new Response('Server error', { status: 500 });
    }
};
