// User.ts
export class User {
    constructor(
        public id: string,
        public name: string,
        public passwordHash: string,
        public budget: number,
        public pets: string[],
        public role: 'user' | 'admin',
        public inventory: Record<string, number>
    ) {}

    canAfford(amount: number): boolean {
        return this.budget >= amount;
    }

    spend(amount: number): void {
        if (this.canAfford(amount)) {
            this.budget -= amount;
        } else {
            throw new Error('Insufficient funds');
        }
    }
}
