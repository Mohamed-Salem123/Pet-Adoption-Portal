<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import type { Pet, PetType, SafeUser } from '$lib/types';

    let pets: Pet[] = [];
    let petTypes: PetType[] = [];
    let user: SafeUser | null = null;
    let loading = true;
    let error = '';
    
    // Timers for automatic updates
    let hungerTimer: ReturnType<typeof setInterval>;
    let earnCoinsInterval: ReturnType<typeof setInterval>;
    
    // Timer counter for display (both stats update every 4 minutes)
    let statusUpdateSeconds = 240;
    let alertMessage = '';
    
    // Last update timestamp to track time between page loads
    let lastUpdateTimestamp = 0;
    let lastCoinEarningAttempt = 0;

    async function fetchPets() {
        try {
            const response = await fetch('/api/pets');
            const allPets: Pet[] = await response.json();
            // Filter only user's pets
            pets = allPets.filter((pet: Pet) => {
                return pet.adoptedBy === user?.id || pet.ownerId === user?.id;
            });
            loading = false;
            console.log('Fetched pets:', pets);
        } catch (e) {
            console.error('Error fetching pets:', e);
            error = 'Failed to load pets';
            loading = false;
        }
    }

    async function fetchPetTypes() {
        try {
            const response = await fetch('/api/pet-types');
            petTypes = await response.json();
        } catch (e) {
            error = 'Failed to load pet types';
        }
    }

    async function updateUserData(userData: SafeUser) {
        user = userData;
        localStorage.setItem('user', JSON.stringify(userData));
    }

    async function earnCoins() {
        if (!user) return;

        try {
            // Store attempt timestamp in localStorage
            lastCoinEarningAttempt = Date.now();
            localStorage.setItem('lastCoinEarningAttempt', lastCoinEarningAttempt.toString());
            
            const response = await fetch('/api/coins', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: user.id })
            });

            const data = await response.json();
            
            if (!response.ok) {
                // Show as alert message instead of error
                alertMessage = data.message || 'Failed to earn coins';
                setTimeout(() => alertMessage = '', 3000);
                return;
            }

            await updateUserData(data);
        } catch (e) {
            alertMessage = 'Failed to earn coins';
            setTimeout(() => alertMessage = '', 3000);
        }
    }

    // Function to earn coins automatically
    function startEarnCoinsInterval() {
        // Clear existing interval if any
        if (earnCoinsInterval) clearInterval(earnCoinsInterval);
        
        // Check if we have a saved last attempt time
        const savedLastAttempt = localStorage.getItem('lastCoinEarningAttempt');
        if (savedLastAttempt) {
            lastCoinEarningAttempt = parseInt(savedLastAttempt);
        }
        
        // Only trigger immediate earn if we haven't tried recently
        const timeSinceLastAttempt = Date.now() - lastCoinEarningAttempt;
        if (timeSinceLastAttempt > 5 * 60 * 1000 || !savedLastAttempt) {
            earnCoins();
        }
        
        earnCoinsInterval = setInterval(earnCoins, 60000);
    }
    
    async function updatePetStatus() {
        if (!pets.length) return;
        
        try {
            // Get current timestamp
            const currentTime = Date.now();
            
            // Check if we need to apply multiple updates (if much time has passed since last update)
            const elapsedSeconds = lastUpdateTimestamp > 0 ? Math.floor((currentTime - lastUpdateTimestamp) / 1000) : 0;
            const numberOfUpdates = Math.floor(elapsedSeconds / 240); // 240 seconds = 4 minutes
            
            // If significant time passed while away, apply multiple updates
            if (numberOfUpdates > 0) {
                console.log(`Applying ${numberOfUpdates} updates due to elapsed time`);
                
                const updatedPets = [...pets];
                let needsUpdate = false;
                
                for (const pet of updatedPets) {
                    // Apply multiple updates based on time passed
                    pet.hunger = Math.min(100, pet.hunger + (10 * numberOfUpdates));
                    pet.happiness = Math.max(0, pet.happiness - (10 * numberOfUpdates));
                    needsUpdate = true;
                }
                
                if (needsUpdate) {
                    pets = updatedPets;
                    await savePetsStatus(updatedPets);
                }
                
                // Reset the timer for the next update
                statusUpdateSeconds = 240;
            }
            // Otherwise check the normal timer
            else if (statusUpdateSeconds <= 0) {
                const updatedPets = [...pets];
                let needsUpdate = false;
                
                for (const pet of updatedPets) {
                    // Flag to check if this pet needs updating
                    let petNeedsUpdate = false;
                    
                    // Hunger increases by 10
                    const newHunger = Math.min(100, pet.hunger + 10);
                    if (pet.hunger !== newHunger) {
                        pet.hunger = newHunger;
                        petNeedsUpdate = true;
                    }
                    
                    // Happiness decreases by 10
                    const newHappiness = Math.max(0, pet.happiness - 10);
                    if (pet.happiness !== newHappiness) {
                        pet.happiness = newHappiness;
                        petNeedsUpdate = true;
                    }
                    
                    // If this pet needs updating, flag overall update needed
                    if (petNeedsUpdate) {
                        needsUpdate = true;
                    }
                }
                
                // If any pets were updated, update the pets in state and save to backend
                if (needsUpdate) {
                    pets = updatedPets;
                    await savePetsStatus(updatedPets);
                }
                
                // Reset timer when it reaches zero
                statusUpdateSeconds = 240;
            }
            
            // Update last update timestamp
            lastUpdateTimestamp = currentTime;
            localStorage.setItem('lastUpdateTimestamp', lastUpdateTimestamp.toString());
            
        } catch (e) {
            console.error('Error updating pet status:', e);
            error = 'Failed to update pet status automatically';
        }
    }
    
    async function savePetsStatus(updatedPets: Pet[]) {
        try {
            const response = await fetch('/api/pets/status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ pets: updatedPets })
            });
            
            if (!response.ok) {
                throw new Error('Failed to save pet status');
            }
        } catch (e) {
            console.error('Error saving pet status:', e);
        }
    }
    
    function startTimers() {
        // Clear any existing timers
        if (hungerTimer) clearInterval(hungerTimer);
        
        // Check if we have a saved status update timestamp
        const savedUpdateTimestamp = localStorage.getItem('lastUpdateTimestamp');
        if (savedUpdateTimestamp) {
            lastUpdateTimestamp = parseInt(savedUpdateTimestamp);
            
            // Calculate elapsed time since last update
            const currentTime = Date.now();
            const elapsedSeconds = Math.floor((currentTime - lastUpdateTimestamp) / 1000);
            
            // If less than 4 minutes passed, adjust the timer accordingly
            if (elapsedSeconds < 240) {
                statusUpdateSeconds = 240 - elapsedSeconds;
            } else {
                // Apply updates for elapsed time and reset timer
                updatePetStatus();
                statusUpdateSeconds = 240;
            }
        } else {
            // First time, set current time as last update
            lastUpdateTimestamp = Date.now();
            localStorage.setItem('lastUpdateTimestamp', lastUpdateTimestamp.toString());
        }
        
        // Save timer state to localStorage
        localStorage.setItem('statusUpdateSeconds', statusUpdateSeconds.toString());
        
        // Set up single countdown timer (every second)
        hungerTimer = setInterval(() => {
            statusUpdateSeconds--;
            if (statusUpdateSeconds <= 0) {
                updatePetStatus();
            }
            // Save timer state on each tick
            localStorage.setItem('statusUpdateSeconds', statusUpdateSeconds.toString());
            // Force reactivity by reassigning pets array
            pets = [...pets];
        }, 1000);
    }

    async function feedPet(petId: string) {
        if (!user || user.inventory.food <= 0) {
            window.location.href = '/shop';
            return;
        }
        
        // Find the pet
        const pet = pets.find(p => p.id === petId);
        if (!pet) return;
        
        // Check if hunger is already at minimum (0)
        if (pet.hunger <= 0) {
            alertMessage = 'Your pet is not hungry right now!';
            setTimeout(() => alertMessage = '', 3000);
            return;
        }

        try {
            const response = await fetch(`/api/pets/${petId}/feed`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: user?.id })
            });

            const data = await response.json();
            if (!response.ok) {
                error = data.message || 'Failed to feed pet';
                return;
            }

            await fetchPets();
            await updateUserData(data.user);
        } catch (e) {
            error = 'Failed to feed pet';
        }
    }

    async function playWithPet(petId: string) {
        if (!user || user.inventory.toy <= 0) {
            window.location.href = '/shop';
            return;
        }
        
        // Find the pet
        const pet = pets.find(p => p.id === petId);
        if (!pet) return;
        
        // Check if happiness is already at maximum (100)
        if (pet.happiness >= 100) {
            alertMessage = 'Your pet is already as happy as can be!';
            setTimeout(() => alertMessage = '', 3000);
            return;
        }

        try {
            const response = await fetch(`/api/pets/${petId}/play`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: user?.id })
            });

            const data = await response.json();
            if (!response.ok) {
                error = data.message || 'Failed to play with pet';
                return;
            }

            await fetchPets();
            await updateUserData(data.user);
        } catch (e) {
            error = 'Failed to play with pet';
        }
    }

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            window.location.href = '/login';
            return;
        }
        user = JSON.parse(storedUser);
        
        // Load saved timer value if exists
        const savedStatusUpdateSeconds = localStorage.getItem('statusUpdateSeconds');
        if (savedStatusUpdateSeconds) {
            statusUpdateSeconds = parseInt(savedStatusUpdateSeconds);
        }
        
        fetchPets();
        fetchPetTypes();
        startTimers();
        startEarnCoinsInterval();
    });
    
    onDestroy(() => {
        // Clear intervals when component is destroyed
        if (hungerTimer) clearInterval(hungerTimer);
        if (earnCoinsInterval) clearInterval(earnCoinsInterval);
    });
</script>

<div class="container">
    <div class="flex justify-between items-center mb-8">
        <h1 class="text-3xl font-bold">My Pets</h1>
        {#if user}
            <div class="bg-white p-4 rounded-lg shadow">
                <h2 class="text-xl font-semibold mb-2">My Inventory</h2>
                <div class="flex items-center gap-2 mb-4">
                    <span class="text-xl">💰</span>
                    <span>Coins: ${user.budget}</span>
                    <button 
                        on:click={earnCoins}
                        class="ml-2 text-sm bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700"
                    >
                        Earn More
                    </button>
                </div>
                <div class="space-y-2">
                    <div class="flex items-center gap-2">
                        <span class="text-xl">🍖</span>
                        <span>Pet Food: {user.inventory.food}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xl">🧸</span>
                        <span>Pet Toys: {user.inventory.toy}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xl">🦴</span>
                        <span>Pet Treats: {user.inventory.treat}</span>
                    </div>
                </div>
                <a href="/shop" class="inline-block mt-4 text-indigo-600 hover:text-indigo-500">Visit Shop →</a>
            </div>
        {/if}
    </div>

    {#if alertMessage}
        <div class="mb-4 p-4 bg-yellow-100 text-yellow-700 rounded">{alertMessage}</div>
    {/if}

    {#if loading}
        <div class="text-center">Loading pets...</div>
    {:else if error}
        <div class="text-red-500">{error}</div>
    {:else if pets.length === 0}
        <div class="text-center">
            <p class="text-gray-600 mb-4">You haven't adopted any pets yet.</p>
            <a href="/pets" class="btn btn-primary">Browse Available Pets</a>
        </div>
    {:else}
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {#each pets as pet}
                <div class="card">
                    <div class="text-4xl mb-4">
                        {petTypes.find(t => t.id === pet.typeId)?.icon || '🐾'}
                    </div>
                    <h2 class="text-xl font-semibold mb-2">{pet.name}</h2>
                    <div class="text-gray-600 mb-2">
                        Type: {petTypes.find(t => t.id === pet.typeId)?.name || pet.typeId}
                    </div>
                    <div class="mb-2 text-center text-sm text-gray-600">
                        Status updates in {statusUpdateSeconds} seconds
                    </div>
                    <div class="space-y-2 mb-4">
                        <div>
                            <div class="flex justify-between mb-1">
                                <span>Happiness:</span>
                                <span class="text-sm text-gray-600">{pet.happiness}%</span>
                            </div>
                            <div class="w-full bg-gray-200 rounded-full h-2.5">
                                <div class="bg-green-500 h-2.5 rounded-full" style="width: {pet.happiness}%"></div>
                            </div>
                        </div>
                        <div>
                            <div class="flex justify-between mb-1">
                                <span>Hunger:</span>
                                <span class="text-sm text-gray-600">{pet.hunger}%</span>
                            </div>
                            <div class="w-full bg-gray-200 rounded-full h-2.5">
                                <div class="bg-blue-500 h-2.5 rounded-full" style="width: {pet.hunger}%"></div>
                            </div>
                        </div>
                    </div>
                    <div class="flex gap-2">
                        <button 
                            on:click={() => feedPet(pet.id)}
                            class="btn flex-1"
                        >
                            Feed
                        </button>
                        <button 
                            on:click={() => playWithPet(pet.id)}
                            class="btn flex-1"
                        >
                            Play
                        </button>
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>

<style>
    .card {
        background: white;
        padding: 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }

    .btn {
        display: inline-block;
        padding: 0.5rem 1rem;
        border-radius: 0.375rem;
        background-color: #4f46e5;
        color: white;
        text-align: center;
        cursor: pointer;
    }

    .btn:hover {
        background-color: #4338ca;
    }
</style>
