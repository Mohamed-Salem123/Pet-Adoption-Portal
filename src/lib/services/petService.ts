import { Pet } from '$lib/models/Pet';
import { User } from '$lib/models/User';
import { readJSON, writeJSON } from '$lib/utils/fileHelpers';
import path from 'path';

const DATA_PATH = 'static/data';
const PETS_PATH = path.resolve(DATA_PATH, 'pets.json');
const USERS_PATH = path.resolve(DATA_PATH, 'users.json');
const LOG_PATH = path.resolve(DATA_PATH, 'log.json');

export async function getPets(): Promise<Pet[]> {
    return readJSON<Pet[]>(PETS_PATH);
}

export async function getUsers(): Promise<User[]> {
    return readJSON<User[]>(USERS_PATH);
}

export async function savePets(pets: Pet[]) {
    await writeJSON(PETS_PATH, pets);
}

export async function saveUsers(users: User[]) {
    await writeJSON(USERS_PATH, users);
}

export async function logAction(entry: string) {
    const log = await readJSON<string[]>(LOG_PATH);
    log.push(entry);
    await writeJSON(LOG_PATH, log);
}

export async function adoptPet(petId: string, userId: string) {
    const pets = await getPets();
    const users = await getUsers();
    const pet = pets.find(p => p.id === petId);
    const user = users.find(u => u.id === userId);

    if (!pet || !user || pet.adopted) throw new Error('Cannot adopt');

    pet.adopted = true;
    pet.ownerId = user.id;
    user.pets.push(pet.id);

    await savePets(pets);
    await saveUsers(users);
    await logAction(`${user.name} adopted ${pet.name}`);
}

export async function feedPet(petId: string, userId: string) {
    const pets = await getPets();
    const users = await getUsers();
    const pet = pets.find(p => p.id === petId && p.ownerId === userId);
    const user = users.find(u => u.id === userId);

    if (!pet || !user) throw new Error('Invalid request');

    if (user.inventory.food > 0) {
        user.inventory.food--;
    } else {
        user.spend(5);
    }

    pet.feed();

    await savePets(pets);
    await saveUsers(users);
    await logAction(`${user.name} fed ${pet.name} (−$5)`);
}
