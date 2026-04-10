import { readFile, writeFile } from 'fs/promises';
import type { User } from '$lib/types';

const usersPath = 'static/data/users.json';
const COIN_INCREASE = 5;
const EARNING_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

export async function updateUserCoins(userId: string): Promise<User> {
    const usersData = await readFile(usersPath, 'utf-8');
    const users: User[] = JSON.parse(usersData);

    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
        throw new Error('User not found');
    }

    const user = users[userIndex];
    const now = new Date();
    const lastEarning = user.lastCoinEarning ? new Date(user.lastCoinEarning) : new Date(0);

    // Check if enough time has passed since last earning
    if (now.getTime() - lastEarning.getTime() >= EARNING_INTERVAL_MS) {
        user.budget += COIN_INCREASE;
        user.lastCoinEarning = now.toISOString();

        users[userIndex] = user;
        await writeFile(usersPath, JSON.stringify(users, null, 2));
    }

    return user;
}

export async function initializeUser(user: User): Promise<User> {
    user.budget = 50; // Initial coins
    user.lastCoinEarning = new Date().toISOString();
    return user;
}
