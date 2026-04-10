import { readFile } from 'fs/promises';
import type { RequestHandler } from '@sveltejs/kit';

const logsPath = 'static/data/logs.json';

export const GET: RequestHandler = async () => {
    try {
        const logsData = await readFile(logsPath, 'utf-8');
        const logs = JSON.parse(logsData);

        return new Response(JSON.stringify(logs), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        console.error('Error reading logs:', error);
        return new Response('Server error', { status: 500 });
    }
};
