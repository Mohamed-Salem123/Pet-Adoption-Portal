<script lang="ts">
    import { onMount } from 'svelte';
    import type { SafeUser } from '$lib/types';

    let user: SafeUser | null = null;
    let error = '';
    let logs: any[] = [];
    let petTypes: { id: string, name: string, icon: string }[] = [];
    let newPetType = {
        id: '',
        name: '',
        icon: ''
    };
    let newPet = {
        name: '',
        typeId: 'kitten'
    };
    let success = '';

    async function loadPetTypes() {
        try {
            const response = await fetch('/api/pet-types');
            if (response.ok) {
                petTypes = await response.json();
            }
        } catch (e) {
            error = 'Failed to load pet types';
        }
    }

    async function addPetType() {
        if (!newPetType.id || !newPetType.name) {
            error = 'Please fill in all fields';
            return;
        }

        try {
            const response = await fetch('/api/pet-types', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPetType)
            });

            if (response.ok) {
                success = 'Pet type added successfully!';
                newPetType.id = '';
                newPetType.name = '';
                newPetType.icon = '';
                error = '';
                await loadPetTypes();
            } else {
                error = 'Failed to add pet type';
            }
        } catch (e) {
            error = 'Failed to add pet type';
        }
    }

    async function loadLogs() {
        try {
            const response = await fetch('/api/logs');
            if (response.ok) {
                logs = await response.json();
                logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
            }
        } catch (e) {
            error = 'Failed to load logs';
        }
    }

    async function addPet() {
        if (!newPet.name) {
            error = 'Please enter a pet name';
            return;
        }

        try {
            const response = await fetch('/api/pets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newPet)
            });

            if (response.ok) {
                success = 'Pet added successfully!';
                newPet.name = '';
                error = '';
            } else {
                error = 'Failed to add pet';
            }
        } catch (e) {
            error = 'Failed to add pet';
        }
    }

    onMount(() => {
        const userData = localStorage.getItem('user');
        if (!userData) {
            window.location.href = '/login';
            return;
        }

        try {
            user = JSON.parse(userData);
            if (user?.role !== 'admin') {
                window.location.href = '/';
                return;
            }
            loadLogs();
            loadPetTypes();
        } catch (e) {
            window.location.href = '/login';
        }
    });

    function logout() {
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
</script>

<div class="min-h-screen bg-gray-100 py-6 px-4">
    {#if user}
        <div class="max-w-4xl mx-auto">
            <div class="bg-white shadow rounded-lg p-6 mb-6">
                <div class="flex justify-between items-center mb-6">
                    <h1 class="text-2xl font-bold">Admin Dashboard</h1>
                    <button 
                        class="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                        on:click={logout}
                    >
                        Sign Out
                    </button>
                </div>

                <div class="bg-green-100 border-l-4 border-green-500 p-4 mb-6">
                    <p class="text-green-700">Welcome back, {user.name}!</p>
                    <p class="text-sm text-green-600">You are logged in as an administrator.</p>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h2 class="text-lg font-semibold mb-4">Add New Pet Type</h2>
                        <form class="space-y-4" on:submit|preventDefault={addPetType}>
                            <div>
                                <label for="type-id" class="block text-sm font-medium text-gray-700">Type ID</label>
                                <input
                                    id="type-id"
                                    type="text"
                                    bind:value={newPetType.id}
                                    class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    placeholder="e.g. kitten"
                                />
                            </div>
                            <div>
                                <label for="type-name" class="block text-sm font-medium text-gray-700">Type Name</label>
                                <input
                                    id="type-name"
                                    type="text"
                                    bind:value={newPetType.name}
                                    class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    placeholder="e.g. Kitten"
                                />
                            </div>
                            <div>
                                <label for="type-icon" class="block text-sm font-medium text-gray-700">
                                    Icon (Optional)
                                    <span class="text-gray-500 text-xs">- emoji or text symbol</span>
                                </label>
                                <input
                                    id="type-icon"
                                    type="text"
                                    bind:value={newPetType.icon}
                                    class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    placeholder="e.g. 🐱"
                                />
                            </div>
                            <button
                                type="submit"
                                class="w-full bg-green-600 text-white rounded px-4 py-2 hover:bg-green-700"
                            >
                                Add Pet Type
                            </button>
                        </form>
                        {#if success}
                            <div class="mt-4 p-2 bg-green-100 text-green-700 rounded">{success}</div>
                        {/if}
                    </div>

                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h2 class="text-lg font-semibold mb-4">Add New Pet</h2>
                        <form class="space-y-4" on:submit|preventDefault={addPet}>
                            <div>
                                <label for="pet-name" class="block text-sm font-medium text-gray-700">Pet Name</label>
                                <input
                                    id="pet-name"
                                    type="text"
                                    bind:value={newPet.name}
                                    class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                    placeholder="Enter pet name"
                                />
                            </div>
                            <div>
                                <label for="pet-type" class="block text-sm font-medium text-gray-700">Pet Type</label>
                                <select
                                    id="pet-type"
                                    bind:value={newPet.typeId}
                                    class="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                                >
                                    {#each petTypes as type}
                                        <option value={type.id}>{type.name} {type.icon || ''}</option>
                                    {/each}
                                </select>
                            </div>
                            <button
                                type="submit"
                                class="w-full bg-green-600 text-white rounded px-4 py-2 hover:bg-green-700"
                            >
                                Add Pet
                            </button>
                        </form>
                    </div>

                    <div class="bg-gray-50 p-4 rounded-lg">
                        <h2 class="text-lg font-semibold mb-4">User Activity Logs</h2>
                        <div class="space-y-2 max-h-96 overflow-y-auto">
                            {#each logs as log}
                                <div class="p-2 bg-white rounded shadow">
                                    <p class="text-sm">
                                        <span class="font-medium">{log.userName}</span> 
                                        {log.action} {log.petName}
                                        {#if log.cost}
                                            (−${log.cost})
                                        {/if}
                                        <span class="text-gray-500 text-xs block">
                                            {new Date(log.timestamp).toLocaleString()}
                                        </span>
                                    </p>
                                </div>
                            {/each}
                        </div>
                    </div>
                </div>
            </div>

            {#if error}
                <div class="bg-red-100 border-l-4 border-red-500 p-4 text-red-700">{error}</div>
            {/if}
        </div>
    {/if}
</div>
