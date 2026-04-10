<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import type { Pet, PetType, SafeUser } from '$lib/types';

    let pets: Pet[] = [];
    let petTypes: PetType[] = [];
    let selectedType: string = '';
    let loading = true;
    let error = '';
    let success = '';
    let warning = '';
    let user: SafeUser | null = null;
    
    // Track if values have changed and need to be saved
    let petsChanged = false;
    // Interval for updating pet status
    let statusUpdateInterval: ReturnType<typeof setInterval> | null = null;
    // Save cached values on page unload
    let lastSavedTime = Date.now();

    // Load cached pets from localStorage if available
    function loadCachedPets() {
        try {
            const cachedPetsString = localStorage.getItem('cachedPets');
            if (cachedPetsString) {
                const cachedData = JSON.parse(cachedPetsString);
                // Only use cached data if it's recent (less than 5 minutes old)
                if (cachedData.timestamp && Date.now() - cachedData.timestamp < 5 * 60 * 1000) {
                    pets = cachedData.pets;
                    console.log('Loaded pets from cache:', pets.length);
                    loading = false;
                    return true;
                }
            }
        } catch (e) {
            console.error('Error loading cached pets:', e);
        }
        return false;
    }

    // Save pets to localStorage
    function cachePets() {
        try {
            const cacheData = {
                pets,
                timestamp: Date.now()
            };
            localStorage.setItem('cachedPets', JSON.stringify(cacheData));
            console.log('Saved pets to cache:', pets.length);
        } catch (e) {
            console.error('Error caching pets:', e);
        }
    }

    // Update pet hunger and happiness values periodically
    function startStatusUpdates() {
        if (statusUpdateInterval) {
            clearInterval(statusUpdateInterval);
        }
        
        statusUpdateInterval = setInterval(() => {
            if (pets.length > 0) {
                let changed = false;
                let updatedPets = [];
                
                // Update hunger and happiness for each pet
                for (const pet of pets) {
                    if (pet.adoptedBy) {
                        // Decrease happiness and increase hunger over time
                        const newHappiness = Math.max(0, pet.happiness - 0.05);
                        const newHunger = Math.min(100, pet.hunger + 0.08);
                        if (newHappiness !== pet.happiness || newHunger !== pet.hunger) {
                            changed = true;
                            updatedPets.push({ ...pet, happiness: newHappiness, hunger: newHunger });
                        } else {
                            updatedPets.push(pet);
                        }
                    } else {
                        updatedPets.push(pet);
                    }
                }
                if (changed) {
                    pets = [...updatedPets]; // Force Svelte reactivity
                    petsChanged = true;
                    cachePets();
                    // Debugging log
                    console.log('Updated pets:', pets.map(p => ({id: p.id, hunger: p.hunger, happiness: p.happiness})));
                    // Save to server if it's been at least 30 seconds since last save
                    const now = Date.now();
                    if (now - lastSavedTime > 30000) {
                        savePetsToServer();
                        lastSavedTime = now;
                    }
                }
            }
        }, 1000); // Update every second
    }
    
    // Save updated pet values to the server
    async function savePetsToServer() {
        if (!petsChanged) return;
        
        try {
            console.log('Saving pets to server...');
            const response = await fetch('/api/pets/status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ pets })
            });
            
            if (response.ok) {
                petsChanged = false;
                console.log('Pets saved to server successfully');
            }
        } catch (e) {
            console.error('Error saving pets to server:', e);
        }
    }

    // Handle page visibility changes
    function handleVisibilityChange() {
        if (document.visibilityState === 'hidden') {
            // Page is being hidden (user navigating away) - save state
            savePetsToServer();
        } else if (document.visibilityState === 'visible') {
            // Page is becoming visible again - restart updates if needed
            if (!statusUpdateInterval) {
                startStatusUpdates();
            }
        }
    }

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            user = JSON.parse(storedUser);
        }
        
        // Try to load from cache first
        const loadedFromCache = loadCachedPets();
        
        // Always fetch from server regardless
        fetchPets();
        fetchPetTypes();
        
        // Start the status update interval
        startStatusUpdates();
        
        // Add visibility change listener
        document.addEventListener('visibilitychange', handleVisibilityChange);
        
        // Add beforeunload event to save data when navigating away
        window.addEventListener('beforeunload', () => {
            savePetsToServer();
        });
    });

    async function fetchPets() {
        try {
            const response = await fetch('/api/pets');
            if (response.ok) {
                const fetchedPets = await response.json();
                pets = fetchedPets;
                cachePets();
                loading = false;
            } else {
                error = 'Failed to load pets';
                loading = false;
            }
        } catch (e) {
            error = 'Failed to load pets';
            loading = false;
        }
    }

    async function adoptPet(petId: string) {
        if (!user) {
            window.location.href = '/login';
            return;
        }

        try {
            const response = await fetch(`/api/pets/${petId}/adopt`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: user.id })
            });

            if (!response.ok) {
                const data = await response.json();
                error = data.message || 'Failed to adopt pet';
                return;
            }

            // Refresh pets list after adoption
            await fetchPets();
        } catch (e) {
            error = 'Failed to adopt pet';
        }
    }

    async function returnPet(petId: string) {
        if (!user) {
            window.location.href = '/login';
            return;
        }

        error = ''; // Clear any previous errors
        warning = ''; // Clear any previous warnings
        try {
            console.log('Attempting to return pet:', petId);
            const response = await fetch(`/api/pets/${petId}/return`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userId: user.id })
            });

            const data = await response.json();
            console.log('Return response:', { status: response.status, data });

            if (!response.ok) {
                error = data.error || 'Failed to return pet';
                return;
            }

            // Show warning if present
            if (data.message) {
                warning = data.message;
            }

            // Update local user data with new budget
            if (data.user) {
                const updatedUser = {
                    ...user,
                    ...data.user,
                    lastCoinEarning: user.lastCoinEarning // Preserve this from the current user
                };
                localStorage.setItem('user', JSON.stringify(updatedUser));
                user = updatedUser;
            }

            // Refresh pets list after returning
            await fetchPets();
        } catch (e) {
            console.error('Error returning pet:', e);
            error = 'Failed to return pet. Please try again.';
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

    function filterPets(pets: Pet[], type: string): Pet[] {
        if (!type) return pets;
        return pets.filter(pet => pet.typeId === type);
    }

    $: filteredPets = filterPets(pets, selectedType);

    async function deletePet(id: string) {
        error = '';
        success = '';
        try {
            const response = await fetch(`/api/pets/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const data = await response.json();
                error = data.error || 'Failed to delete pet';
                return;
            }

            success = 'Pet deleted successfully';
            await fetchPets();
        } catch (e) {
            error = 'Failed to delete pet';
        }
    }

    async function deletePetType(id: string) {
        error = '';
        success = '';
        try {
            const response = await fetch(`/api/pet-types/${id}`, {
                method: 'DELETE'
            });

            if (!response.ok) {
                const data = await response.json();
                error = data.error || 'Failed to delete pet type';
                return;
            }

            const data = await response.json();
            success = data.message || 'Pet type deleted successfully';
            await fetchPetTypes();
            await fetchPets();
        } catch (e) {
            error = 'Failed to delete pet type';
        }
    }
    // Clean up on component destroy
    onDestroy(() => {
        // Save any unsaved changes
        if (petsChanged) {
            savePetsToServer();
        }
        
        // Clear the interval
        if (statusUpdateInterval) {
            clearInterval(statusUpdateInterval);
            statusUpdateInterval = null;
        }
        
        // Remove event listeners
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
</script>

<div class="container mx-auto p-4 animate-fade-in">
    <div class="flex justify-between items-center mb-8">
        <h1 class="text-4xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
            Virtual Pet Shop
        </h1>
        {#if user?.role === 'admin'}
            <div class="flex gap-4">
                <a 
                    href="/admin/pets"
                    class="btn btn-primary"
                >
                    <span>✨</span> Manage Pets
                </a>
                <a 
                    href="/admin/pet-types"
                    class="btn btn-secondary"
                >
                    <span>🏷️</span> Manage Types
                </a>
            </div>
        {/if}
    </div>

    {#if error}
        <div class="bg-error-light border border-error-color text-error-color px-6 py-4 rounded-lg mb-6 animate-fade-in">
            <div class="flex items-center gap-2">
                <span>⚠️</span>
                {error}
            </div>
        </div>
    {/if}

    {#if success}
        <div class="bg-secondary-light border border-secondary-color text-secondary-color px-6 py-4 rounded-lg mb-6 animate-fade-in">
            <div class="flex items-center gap-2">
                <span>✅</span>
                {success}
            </div>
        </div>
    {/if}

    <!-- Filter Section -->
    <div class="card mb-8">
        <div class="form-group mb-0">
            <label for="petType" class="form-label">Filter by Pet Type</label>
            <select 
                id="petType"
                bind:value={selectedType}
                class="form-select"
            >
                <option value="">🐾 All Types</option>
                {#each petTypes as type}
                    <option value={type.id}>{type.icon} {type.name}</option>
                {/each}
            </select>
        </div>
    </div>

    {#if loading}
        <div class="text-center py-12">
            <div class="inline-block animate-spin text-4xl mb-4">🌀</div>
            <p class="text-gray-600">Finding your perfect companion...</p>
        </div>
    {:else if error}
        <div class="text-error-color text-center py-12">
            <span class="text-4xl mb-4 block">😢</span>
            {error}
        </div>
    {:else if warning}
        <div class="bg-accent-light text-accent-color px-6 py-4 rounded-lg mb-6">
            <div class="flex items-center gap-2">
                <span>⚠️</span>
                {warning}
            </div>
        </div>
    {:else}
        <!-- Pets Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {#each filteredPets as pet}
                <div class="card group">
                    <div class="flex justify-between items-start mb-6">
                        <div>
                            <h2 class="text-2xl font-bold mb-2">{pet.name}</h2>
                            <div class="badge badge-success">
                                <span class="text-2xl mr-2">
                                    {petTypes.find(t => t.id === pet.typeId)?.icon || '🐾'}
                                </span>
                                {petTypes.find(t => t.id === pet.typeId)?.name}
                            </div>
                        </div>
                        {#if user?.role === 'admin'}
                            <button
                                class="btn btn-error"
                                on:click={() => deletePet(pet.id)}
                            >
                                <span>🗑️</span>
                            </button>
                        {/if}
                    </div>

                    <div class="space-y-4 mb-6">
                        <div>
                            <div class="flex justify-between mb-2">
                                <label for="happiness-{pet.id}" class="text-sm font-medium text-gray-600">Happiness</label>
                                <span class="text-sm font-medium text-secondary-color">{pet.happiness}%</span>
                            </div>
                            <div class="progress-bar" id="happiness-{pet.id}" role="progressbar" aria-valuenow={pet.happiness} aria-valuemin="0" aria-valuemax="100">
                                <div class="progress-bar-fill happiness" style="width: {pet.happiness}%"></div>
                            </div>
                        </div>
                        <div>
                            <div class="flex justify-between mb-2">
                                <label for="hunger-{pet.id}" class="text-sm font-medium text-gray-600">Hunger</label>
                                <span class="text-sm font-medium text-accent-color">{pet.hunger}%</span>
                            </div>
                            <div class="progress-bar" id="hunger-{pet.id}" role="progressbar" aria-valuenow={pet.hunger} aria-valuemin="0" aria-valuemax="100">
                                <div class="progress-bar-fill hunger" style="width: {pet.hunger}%"></div>
                            </div>
                        </div>
                    </div>

                    <div class="mt-6">
                        {#if pet.adoptedBy}
                            {#if pet.adoptedBy === user?.id}
                                <button
                                    class="btn btn-error w-full group-hover:animate-pulse"
                                    on:click={() => returnPet(pet.id)}
                                >
                                    <span>💔</span> Return Pet
                                </button>
                            {:else}
                                <div class="badge w-full text-center py-2">
                                    <span>🏠</span> Already Adopted
                                </div>
                            {/if}
                        {:else}
                            <button
                                class="btn btn-secondary w-full group-hover:animate-pulse"
                                on:click={() => adoptPet(pet.id)}
                            >
                                <span>💝</span> Adopt Now
                            </button>
                        {/if}
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>

<style>
    /* Add any additional component-specific styles here */
    :global(.bg-gradient-to-r) {
        background-image: linear-gradient(to right, var(--primary-color), var(--secondary-color));
    }
    
    :global(.bg-clip-text) {
        -webkit-background-clip: text;
        background-clip: text;
    }
    
    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
    }
    
    :global(.group-hover\:animate-pulse:hover) {
        animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }
</style>
