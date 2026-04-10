import type { RequestHandler } from '@sveltejs/kit';
import bcrypt from 'bcrypt';
import { readFile } from 'fs/promises';
import type { User, SafeUser } from '$lib/types';

const usersPath = 'static/data/users.json';

export const POST: RequestHandler = async ({ request }) => {
	const { name, password } = await request.json();

	if (!name || !password) {
		return new Response('Missing credentials', { status: 400 });
	}

	try {
		const usersData = await readFile(usersPath, 'utf-8');
		const users: User[] = JSON.parse(usersData);

		const user = users.find(u => u.name === name);
		if (!user) {
			return new Response('Invalid credentials', { status: 401 });
		}

		const validPassword = await bcrypt.compare(password, user.passwordHash);
		if (!validPassword) {
			return new Response('Invalid credentials', { status: 401 });
		}

		const safeUser: SafeUser = {
			id: user.id,
			name: user.name,
			budget: user.budget,
			role: user.role,
			inventory: user.inventory,
			lastCoinEarning: user.lastCoinEarning
		};

		return new Response(JSON.stringify(safeUser), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (error) {
		console.error('Login error:', error);
		return new Response('Server error', { status: 500 });
	}
};
