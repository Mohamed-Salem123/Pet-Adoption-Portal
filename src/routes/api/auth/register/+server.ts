import type { RequestHandler } from '@sveltejs/kit';
import bcrypt from 'bcrypt';
import { readFile, writeFile } from 'fs/promises';
import type { User, SafeUser } from '$lib/types';
import { initializeUser } from '$lib/server/coinService';

const usersPath = 'static/data/users.json';
const ADMIN_USERNAME = 'admin';

export const POST: RequestHandler = async ({ request }) => {
	const { name, password } = await request.json();

	if (!name || !password) {
		return new Response('Missing credentials', { status: 400 });
	}

	try {
		const usersData = await readFile(usersPath, 'utf-8');
		const users: User[] = JSON.parse(usersData);

		if (users.some(u => u.name === name)) {
			return new Response('Username already taken', { status: 400 });
		}

		const saltRounds = 10;
		const passwordHash = await bcrypt.hash(password, saltRounds);

		let newUser: User = {
			id: crypto.randomUUID(),
			name,
			passwordHash,
			budget: 0,
			role: name === ADMIN_USERNAME ? 'admin' : 'user',
			inventory: {
				food: 2,
				toy: 1,
				treat: 1
			}
		};

		// Initialize user with coins if they're not admin
		if (newUser.role !== 'admin') {
			newUser = await initializeUser(newUser);
		}

		users.push(newUser);
		await writeFile(usersPath, JSON.stringify(users, null, 2));

		const safeUser: SafeUser = {
			id: newUser.id,
			name: newUser.name,
			budget: newUser.budget,
			role: newUser.role,
			inventory: newUser.inventory
		};

		return new Response(JSON.stringify(safeUser), {
			status: 201,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (error) {
		console.error('Registration error:', error);
		return new Response('Server error', { status: 500 });
	}
};