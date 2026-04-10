import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, User } from '$lib/types';

const petsPath = 'static/data/pets.json';
const usersPath = 'static/data/users.json';
const logsPath = 'static/data/logs.json';

async function logAdoption(userId: string, userName: string, petName: string) {
    const logsData = await readFile(logsPath, 'utf-8');
    const logs = JSON.parse(logsData);
    
    logs.push({
        id: crypto.randomUUID(),
        userId,
        userName,
        action: 'adopted',
        petName,
        timestamp: new Date().toISOString()
    });
    
    await writeFile(logsPath, JSON.stringify(logs, null, 2));
}

export const POST: RequestHandler = async ({ params, request }) => {
    const petId = params.id;
    const { userId } = await request.json();
    
    if (!petId || !userId) {
        return new Response('Invalid request', { status: 400 });
    }
    
    try {
        const petsData = await readFile(petsPath, 'utf-8');
        const pets: Pet[] = JSON.parse(petsData);
        
        const petIndex = pets.findIndex(p => p.id === petId);
        if (petIndex === -1) {
            return new Response('Pet not found', { status: 404 });
        }
        
        const pet = pets[petIndex];
        if (pet.adoptedBy) {
            return new Response('Pet already adopted', { status: 400 });
        }
        
        // Get user data
        const usersData = await readFile(usersPath, 'utf-8');
        const users: User[] = JSON.parse(usersData);
        const user = users.find(u => u.id === userId);
        if (!user) {
            return new Response('User not found', { status: 404 });
        }

        // Update pet
        pet.adoptedBy = userId;
        pets[petIndex] = pet;
        await writeFile(petsPath, JSON.stringify(pets, null, 2));
        
        // Log the adoption
        await logAdoption(userId, user.name, pet.name);
        
        return json(pet);
        
    } catch (error) {
        console.error('Adoption error:', error);
        return new Response('Server error', { status: 500 });
    }
};
