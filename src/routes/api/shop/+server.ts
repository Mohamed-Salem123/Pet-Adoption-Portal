import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { User, LogEntry } from '$lib/types';
import crypto from 'crypto';

const usersPath = 'static/data/users.json';
const logsPath = 'static/data/logs.json';

type ItemType = 'food' | 'toy' | 'treat';

const ITEM_COSTS: Record<ItemType, number> = {
    food: 10,
    toy: 15,
    treat: 8
};

async function logPurchase(userId: string, userName: string, item: ItemType, cost: number) {
    const logsData = await readFile(logsPath, 'utf-8');
    const logs = JSON.parse(logsData);

    logs.push({
        id: crypto.randomUUID(),
        userId,
        userName,
        action: `bought ${item}`,
        cost,
        timestamp: new Date().toISOString()
    });

    await writeFile(logsPath, JSON.stringify(logs, null, 2));
}

export const POST: RequestHandler = async ({ request }) => {
    try {
        const data = await request.json();
        const userId = data.userId as string;
        const itemId = data.itemId as ItemType;
        const price = data.price as number;

        if (!userId || !itemId || typeof price !== 'number' || 
            !ITEM_COSTS[itemId]) {
            return new Response('Invalid request', { status: 400 });
        }

        const usersData = await readFile(usersPath, 'utf-8');
        const users: User[] = JSON.parse(usersData);

        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            return new Response('User not found', { status: 404 });
        }

        const user = users[userIndex];
        if (user.budget < price) {
            return new Response(JSON.stringify({ message: 'Insufficient funds' }), { 
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Update user's budget and inventory
        user.budget -= price;
        user.inventory[itemId] = (user.inventory[itemId] || 0) + 1;

        // Save updated user data
        users[userIndex] = user;
        await writeFile(usersPath, JSON.stringify(users, null, 2));

        // Log the purchase
        await logPurchase(userId, user.name, itemId, price);

        return json(user);
    } catch (error) {
        console.error('Shop error:', error);
        return new Response(JSON.stringify({ message: 'Server error' }), { 
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};
