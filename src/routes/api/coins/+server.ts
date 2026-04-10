import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { User } from '$lib/types';

const usersPath = 'static/data/users.json';
const COIN_REGENERATION_AMOUNT = 10;
const COIN_REGENERATION_INTERVAL = 5 * 60 * 1000; // 5 minutes in milliseconds

export const POST: RequestHandler = async ({ request }) => {
    const { userId } = await request.json();

    if (!userId) {
        return new Response('Missing user ID', { status: 400 });
    }

    try {
        const usersData = await readFile(usersPath, 'utf-8');
        const users: User[] = JSON.parse(usersData);

        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex === -1) {
            return new Response('User not found', { status: 404 });
        }

        const user = users[userIndex];
        const now = new Date();
        const lastCoinEarning = new Date(user.lastCoinEarning);
        const timeDiff = now.getTime() - lastCoinEarning.getTime();

        if (timeDiff < COIN_REGENERATION_INTERVAL) {
            const timeLeft = Math.ceil((COIN_REGENERATION_INTERVAL - timeDiff) / 1000);
            return new Response(JSON.stringify({
                message: `Please wait ${timeLeft} seconds before earning more coins`,
                timeLeft
            }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Update user's budget and last coin earning time
        user.budget += COIN_REGENERATION_AMOUNT;
        user.lastCoinEarning = now.toISOString();

        // Save changes
        users[userIndex] = user;
        await writeFile(usersPath, JSON.stringify(users, null, 2));

        return json(user);
    } catch (error) {
        console.error('Coin regeneration error:', error);
        return new Response('Server error', { status: 500 });
    }
};
