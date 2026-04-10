// Puppy.ts
import { Pet } from './Pet';

export class Puppy extends Pet {
    constructor(...args: ConstructorParameters<typeof Pet>) {
        super(...args);
        this.type = 'puppy';
    }
}
