export interface PetType {
	id: string;
	name: string;
	icon?: string;
}

export const DEFAULT_PET_TYPES: PetType[] = [
	{ id: 'kitten', name: 'Kitten' },
	{ id: 'puppy', name: 'Puppy' }
];

export interface Pet {
	id: string;
	name: string;
	typeId: string;
	hunger: number;
	happiness: number;
	adoptedBy?: string; // user id
	ownerId?: string; // alternative user id field
	createdAt: string;
}

export interface User {
	id: string;
	name: string;
	passwordHash: string;
	budget: number;
	role: 'user' | 'admin';
	lastCoinEarning?: string; // ISO timestamp
	inventory: {
		food: number;
		toy: number;
		treat: number;
	};
}

export type SafeUser = Omit<User, 'passwordHash'> & {
	lastCoinEarning?: string;
};

export interface LogEntry {
	id: string;
	userId: string;
	action: string;
	timestamp: string;
	cost?: number;
	petId?: string;
}
