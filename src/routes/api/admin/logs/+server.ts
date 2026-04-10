import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile } from 'fs/promises';
import type { LogEntry, User } from '$lib/types';

const logsPath = 'static/data/log.json';
const usersPath = 'static/data/users.json';

async function isAdmin(userId: string): Promise<boolean> {
    const usersData = await readFile(usersPath, 'utf-8');
    const users: User[] = JSON.parse(usersData);
    const user = users.find(u => u.id === userId);
    return user?.role === 'admin';
}

export const GET: RequestHandler = async ({ url }) => {
    const userId = url.searchParams.get('userId');
    
    if (!userId) {
        return new Response('Unauthorized', { status: 401 });
    }

    try {
        // Check if user is admin
        if (!await isAdmin(userId)) {
            return new Response('Forbidden', { status: 403 });
        }

        const logsData = await readFile(logsPath, 'utf-8');
        const logs: LogEntry[] = JSON.parse(logsData);

        // Get user data to include names in the response
        const usersData = await readFile(usersPath, 'utf-8');
        const users: User[] = JSON.parse(usersData);
        const userMap = new Map(users.map(u => [u.id, u.name]));

        // Enhance logs with user names
        const enhancedLogs = logs.map(log => ({
            ...log,
            userName: userMap.get(log.userId) || 'Unknown User'
        }));

        return json(enhancedLogs);
    } catch (error) {
        console.error('Error reading logs:', error);
        return new Response('Server error', { status: 500 });
    }
};
