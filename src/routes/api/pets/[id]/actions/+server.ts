import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, User, LogEntry } from '$lib/types';
import { updateUserCoins } from '$lib/server/coinService';

const petsPath = 'static/data/pets.json';
const usersPath = 'static/data/users.json';
const logsPath = 'static/data/log.json';

interface ActionRequest {
    action: 'feed' | 'play' | 'return';
    userId: string;
}

const COSTS = {
    feed: 5,
    play: 10,
    return: 20
};

interface PetEffects {
    hunger?: number;
    happiness?: number;
}

const EFFECTS: Record<'feed' | 'play', PetEffects> = {
    feed: { hunger: -20 },
    play: { happiness: 30 }
};

async function updateUserBudget(userId: string, cost: number): Promise<User> {
    const usersData = await readFile(usersPath, 'utf-8');
    const users: User[] = JSON.parse(usersData);
    
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) throw new Error('User not found');
    
    const user = users[userIndex];
    if (user.budget < cost) throw new Error('Insufficient funds');
    
    user.budget -= cost;
    await writeFile(usersPath, JSON.stringify(users, null, 2));
    
    return user;
}

async function logAction(userId: string, petId: string, action: string, cost: number) {
    const logsData = await readFile(logsPath, 'utf-8');
    const logs: LogEntry[] = JSON.parse(logsData);
    
    const newLog: LogEntry = {
        id: crypto.randomUUID(),
        userId,
        petId,
        action,
        cost,
        timestamp: new Date().toISOString()
    };
    
    logs.push(newLog);
    await writeFile(logsPath, JSON.stringify(logs, null, 2));
}

export const POST: RequestHandler = async ({ params, request }) => {
    const petId = params.id;
    const { action, userId }: ActionRequest = await request.json();
    
    if (!petId || !action || !userId || !COSTS[action]) {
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
        if (pet.adoptedBy !== userId) {
            return new Response('Not authorized', { status: 403 });
        }
        
        // Update user's coins and budget
        const user = await updateUserCoins(userId);
        const cost = COSTS[action];
        const updatedUser = await updateUserBudget(userId, cost);
        
        // Apply action effects
        if (action === 'return') {
            delete pet.adoptedBy;
        } else if (action === 'feed' || action === 'play') {
            const effects = EFFECTS[action];
            if ('hunger' in effects && effects.hunger !== undefined) {
                pet.hunger = Math.max(0, Math.min(100, pet.hunger + effects.hunger));
            }
            if ('happiness' in effects && effects.happiness !== undefined) {
                pet.happiness = Math.max(0, Math.min(100, pet.happiness + effects.happiness));
            }
        }
        
        pets[petIndex] = pet;
        await writeFile(petsPath, JSON.stringify(pets, null, 2));
        
        // Log the action
        await logAction(userId, petId, action, cost);
        
        return json({ pet, user: updatedUser });
        
    } catch (error: unknown) {
        console.error('Pet action error:', error);
        if (error instanceof Error && error.message === 'Insufficient funds') {
            return new Response('Insufficient funds', { status: 400 });
        }
        return new Response('Server error', { status: 500 });
    }
};
