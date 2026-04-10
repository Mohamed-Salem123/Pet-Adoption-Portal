<script lang="ts">
    import { onMount } from 'svelte';
    import type { PetType, SafeUser } from '$lib/types';

    let petTypes: PetType[] = [];
    let loading = true;
    let error = '';
    let success = '';
    let user: SafeUser | null = null;

    // Form data
    let newPetType = {
        id: '',
        name: '',
        icon: ''
    };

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
        fetchPetTypes();
    });

    async function fetchPetTypes() {
        try {
            const response = await fetch('/api/pet-types');
            petTypes = await response.json();
            loading = false;
        } catch (e) {
            error = 'Failed to load pet types';
            loading = false;
        }
    }

    async function addPetType() {
        if (!newPetType.id || !newPetType.name) {
            error = 'ID and name are required';
            return;
        }

        error = '';
        success = '';
        try {
            const response = await fetch('/api/pet-types', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newPetType)
            });

            if (!response.ok) {
                const data = await response.json();
                error = data.error || 'Failed to add pet type';
                return;
            }

            success = 'Pet type added successfully';
            newPetType = { id: '', name: '', icon: '' };
            await fetchPetTypes();
        } catch (e) {
            error = 'Failed to add pet type';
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

            success = 'Pet type deleted successfully';
            await fetchPetTypes();
        } catch (e) {
            error = 'Failed to delete pet type';
        }
    }
</script>

<div class="container mx-auto p-4">
    <h1 class="text-3xl font-bold mb-6">Manage Pet Types</h1>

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

        <!-- Add New Pet Type Form -->
        <div class="bg-white shadow-md rounded px-8 pt-6 pb-8 mb-4">
            <h2 class="text-xl font-semibold mb-4">Add New Pet Type</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block text-gray-700 text-sm font-bold mb-2" for="id">
                        ID
                    </label>
                    <input
                        class="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                        id="id"
                        type="text"
                        placeholder="e.g., hamster"
                        bind:value={newPetType.id}
                    />
                </div>
                <div>
                    <label class="block text-gray-700 text-sm font-bold mb-2" for="name">
                        Name
                    </label>
                    <input
                        class="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                        id="name"
                        type="text"
                        placeholder="e.g., Hamster"
                        bind:value={newPetType.name}
                    />
                </div>
                <div>
                    <label class="block text-gray-700 text-sm font-bold mb-2" for="icon">
                        Icon (Emoji)
                    </label>
                    <input
                        class="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                        id="icon"
                        type="text"
                        placeholder="e.g., 🐹"
                        bind:value={newPetType.icon}
                    />
                </div>
            </div>
            <div class="mt-4">
                <button
                    class="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                    on:click={addPetType}
                >
                    Add Pet Type
                </button>
            </div>
        </div>

        <!-- Pet Types List -->
        <div class="bg-white shadow-md rounded px-8 pt-6 pb-8">
            <h2 class="text-xl font-semibold mb-4">Existing Pet Types</h2>
            <div class="overflow-x-auto">
                <table class="min-w-full">
                    <thead>
                        <tr>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">ID</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Name</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300 text-left text-sm leading-4 tracking-wider">Icon</th>
                            <th class="px-6 py-3 border-b-2 border-gray-300"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each petTypes as type}
                            <tr>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">{type.id}</td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300">{type.name}</td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300text-2xl">{type.icon || '🐾'}</td>
                                <td class="px-6 py-4 whitespace-no-wrap border-b border-gray-300 text-right">
                                    <button
                                        class="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
                                        on:click={() => deletePetType(type.id)}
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
