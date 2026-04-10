import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, User } from '$lib/types';
import { existsSync } from 'fs';

const petsPath = 'static/data/pets.json';
const usersPath = 'static/data/users.json';
const logsPath = 'static/data/logs.json';

async function readJsonFile(path: string) {
    try {
        const data = await readFile(path, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${path}:`, error);
        throw error;
    }
}

async function writeJsonFile(path: string, data: any) {
    try {
        await writeFile(path, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error(`Error writing ${path}:`, error);
        throw error;
    }
}

async function logReturn(userId: string, userName: string, petName: string, currentBudget: number) {
    try {
        // Create empty logs array if file doesn't exist
        if (!existsSync(logsPath)) {
            await writeJsonFile(logsPath, []);
        }

        const logs = await readJsonFile(logsPath);
        
        logs.push({
            id: crypto.randomUUID(),
            userId,
            userName,
            action: 'returned',
            petName,
            cost: 20,
            resultingBudget: currentBudget,
            timestamp: new Date().toISOString()
        });
        
        await writeJsonFile(logsPath, logs);
    } catch (error) {
        console.error('Error logging return:', error);
        // Don't throw error here, just log it
    }
}

export const POST: RequestHandler = async ({ params, request }) => {
    console.log('Return pet request received:', { params });
    const petId = params.id;
    let userId;
    
    try {
        const body = await request.json();
        userId = body.userId;
        console.log('Request body:', { userId });
    } catch (error) {
        console.error('Error parsing request body:', error);
        return json({ error: 'Invalid request body' }, { status: 400 });
    }
    
    if (!petId || !userId) {
        console.error('Missing required fields:', { petId, userId });
        return json({ error: 'Invalid request - missing petId or userId' }, { status: 400 });
    }
    
    try {
        console.log('Reading pets data...');
        const pets: Pet[] = await readJsonFile(petsPath);
        
        const petIndex = pets.findIndex(p => p.id === petId);
        if (petIndex === -1) {
            console.error('Pet not found:', petId);
            return json({ error: 'Pet not found' }, { status: 404 });
        }
        
        const pet = pets[petIndex];
        console.log('Found pet:', { pet });
        
        if (pet.adoptedBy !== userId) {
            console.error('Pet not owned by user:', { petId, userId, adoptedBy: pet.adoptedBy });
            return json({ error: 'You can only return your own pets' }, { status: 403 });
        }

        console.log('Reading users data...');
        const users: User[] = await readJsonFile(usersPath);
        const userIndex = users.findIndex(u => u.id === userId);
        
        if (userIndex === -1) {
            console.error('User not found:', userId);
            return json({ error: 'User not found' }, { status: 404 });
        }

        const user = users[userIndex];
        console.log('Found user:', { userId: user.id, budget: user.budget });

        // Update pet status
        pet.adoptedBy = undefined;
        pet.happiness = 50;
        pet.hunger = 50;
        pets[petIndex] = pet;
        console.log('Updated pet:', { pet });

        // Deduct return fee, allowing negative balance
        user.budget -= 20;
        users[userIndex] = user;
        console.log('Updated user:', { userId: user.id, newBudget: user.budget });

        console.log('Saving changes...');
        await Promise.all([
            writeJsonFile(petsPath, pets),
            writeJsonFile(usersPath, users),
            logReturn(userId, user.name, pet.name, user.budget)
        ]);

        console.log('Return successful');
        return json({ 
            success: true, 
            pet, 
            user,
            message: user.budget < 0 ? `Pet returned. Your balance is now negative: $${user.budget}` : undefined
        });
    } catch (error) {
        console.error('Error returning pet:', error);
        return json({ error: 'Internal server error' }, { status: 500 });
    }
};
