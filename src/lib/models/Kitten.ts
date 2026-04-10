// Kitten.ts
import { Pet } from './Pet';

export class Kitten extends Pet {
    constructor(...args: ConstructorParameters<typeof Pet>) {
        super(...args);
        this.type = 'kitten';
    }
}
