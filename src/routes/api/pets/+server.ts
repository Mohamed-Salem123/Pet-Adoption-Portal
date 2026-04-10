import { json } from '@sveltejs/kit';
import type { RequestHandler } from '@sveltejs/kit';
import { readFile, writeFile } from 'fs/promises';
import type { Pet, PetType } from '$lib/types';

const petsPath = 'static/data/pets.json';

export const GET: RequestHandler = async ({ url }) => {
	try {
		const [petsData, petTypesData] = await Promise.all([
			readFile(petsPath, 'utf-8'),
			readFile('static/data/pet-types.json', 'utf-8')
		]);

		const pets: Pet[] = JSON.parse(petsData);
		const petTypes: PetType[] = JSON.parse(petTypesData);

		// Filter by type if specified
		const typeId = url.searchParams.get('type');
		if (typeId && petTypes.some(t => t.id === typeId)) {
			const filteredPets = pets.filter(pet => pet.typeId === typeId);
			return json(filteredPets);
		}

		return json(pets);
	} catch (error) {
		console.error('Error reading pets:', error);
		return new Response('Server error', { status: 500 });
	}
};

export const POST: RequestHandler = async ({ request }) => {
	const data = await request.json();

	if (!data.name || !data.typeId) {
		return new Response('Invalid pet data', { status: 400 });
	}

	try {
		const [petsData, petTypesData] = await Promise.all([
			readFile(petsPath, 'utf-8'),
			readFile('static/data/pet-types.json', 'utf-8')
		]);

		const pets: Pet[] = JSON.parse(petsData);
		const petTypes: PetType[] = JSON.parse(petTypesData);

		// Validate pet type
		if (!petTypes.some(t => t.id === data.typeId)) {
			return new Response('Invalid pet type', { status: 400 });
		}

		const newPet: Pet = {
			id: crypto.randomUUID(),
			name: data.name,
			typeId: data.typeId,
			hunger: 50,
			happiness: 50,
			createdAt: new Date().toISOString()
		};

		pets.push(newPet);
		await writeFile(petsPath, JSON.stringify(pets, null, 2));

		return json(newPet, { status: 201 });
	} catch (error) {
		console.error('Error creating pet:', error);
		return new Response('Server error', { status: 500 });
	}
};
