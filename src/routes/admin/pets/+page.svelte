<script lang="ts">
    import { onMount } from 'svelte';
    import type { Pet, PetType, SafeUser } from '$lib/types';

    let pets: Pet[] = [];
    let petTypes: PetType[] = [];
    let loading = true;
    let error = '';
    let success = '';
    let user: SafeUser | null = null;
    let selectedType = '';

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            user = JSON.parse(storedUser);
            if (user?.role !== 'admin') {
                window.location.href = '/';
                return;
            }
        } else {
            window.location.href = '/login';
            return;
        }
        fetchPets();
        fetchPetTypes();
    });

    async function fetchPets() {
        try {
            const response = await fetch('/api/pets');
            pets = await response.json();
            loading = false;
        } catch (e) {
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

    function filterPets(pets: Pet[], type: string): Pet[] {
        if (!type) return pets;
        return pets.filter(pet => pet.typeId === type);
    }

    $: filteredPets = filterPets(pets, selectedType);
</script>

<div class="container mx-auto p-4">
    <div class="flex justify-between items-center mb-6">
        <h1 class="text-3xl font-bold">Manage Pets</h1>
        <a 
            href="/admin/pet-types" 
            class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
        >
            Manage Pet Types
        </a>
    </div>

    {#if loading}
        <div class="text-center">Loading...</div>
    {:else}
        {#if error}
            <div class="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
            </div>
        {/if}
        {#if success}
            <div class="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
                {success}
            </div>
        {/if}

        <!-- Filter Section -->
        <div class="mb-6">
            <label for="petType" class="block text-sm font-medium text-gray-700">Filter by Type:</label>
            <select 
                id="petType"
                bind:value={selectedType}
                class="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
            >
                <option value="">All Types</option>
                {#each petTypes as type}
                    <option value={type.id}>{type.name} {type.icon || ''}</option>
                {/each}
            </select>
        </div>

        <!-- Pets List -->
        <div class="bg-white shadow-md rounded px-8 pt-6 pb-8">
            <div class="overflow-x-auto">
                <table class="min-w-full">
                    <thead>
                        <tr>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Name</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Type</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Status</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Happiness</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Hunger</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each filteredPets as pet}
                            <tr>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">
                                    {pet.name}
                                </td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">
                                    <span class="text-2xl mr-2">
                                        {petTypes.find(t => t.id === pet.typeId)?.icon || '🐾'}
                                    </span>
                                    {petTypes.find(t => t.id === pet.typeId)?.name || pet.typeId}
                                </td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">
                                    {#if pet.adoptedBy}
                                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                                            Adopted
                                        </span>
                                    {:else}
                                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                            Available
                                        </span>
                                    {/if}
                                </td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">
                                    <div class="w-24 bg-gray-200 rounded-full h-2.5">
                                        <div class="bg-green-500 h-2.5 rounded-full" style="width: {pet.happiness}%"></div>
                                    </div>
                                </td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">
                                    <div class="w-24 bg-gray-200 rounded-full h-2.5">
                                        <div class="bg-blue-500 h-2.5 rounded-full" style="width: {pet.hunger}%"></div>
                                    </div>
                                </td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300 text-right">
                                    <button
                                        class="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                                        on:click={() => deletePet(pet.id)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
        </div>
    {/if}
</div>
