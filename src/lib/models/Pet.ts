// Pet.ts
export class Pet {
    constructor(
        public id: string,
        public name: string,
        public type: string,
        public adopted: boolean,
        public hunger: number,
        public happiness: number,
        public ownerId?: string
    ) {}

    feed(): void {
        this.hunger = Math.max(0, this.hunger - 20);
    }

    play(): void {
        this.happiness = Math.min(100, this.happiness + 30);
    }
    
    // Ensure values stay within limits
    setHunger(value: number): void {
        this.hunger = Math.max(0, Math.min(100, value));
    }
    
    setHappiness(value: number): void {
        this.happiness = Math.max(0, Math.min(100, value));
    }
}
