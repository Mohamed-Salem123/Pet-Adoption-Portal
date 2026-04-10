<script lang="ts">
    import { onMount } from 'svelte';
    import type { SafeUser } from '$lib/types';

    let user: SafeUser | null = null;

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            window.location.href = '/login';
            return;
        }
        user = JSON.parse(storedUser);
    });
</script>

{#if user}
    <div class="px-4 py-6 sm:px-0">
        <div class="bg-white shadow rounded-lg p-8 text-center">
            <h1 class="text-4xl font-bold text-gray-900 mb-4">Welcome, {user.name}!</h1>
            <p class="text-lg text-gray-600 mb-8">
                You have ${user.budget} coins and {Object.entries(user.inventory).map(([item, count]) => `${count} ${item}`).join(', ')}
            </p>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <a
                    href="/pets"
                    class="bg-white border border-gray-200 overflow-hidden shadow-sm rounded-lg p-6 hover:shadow-lg transition-shadow"
                >
                    <div class="text-4xl mb-4">🐾</div>
                    <h3 class="text-lg font-medium text-gray-900">Browse Pets</h3>
                    <p class="mt-2 text-gray-600">Find your perfect companion</p>
                </a>
                <a
                    href="/shop"
                    class="bg-white border border-gray-200 overflow-hidden shadow-sm rounded-lg p-6 hover:shadow-lg transition-shadow"
                >
                    <div class="text-4xl mb-4">🛍️</div>
                    <h3 class="text-lg font-medium text-gray-900">Shop</h3>
                    <p class="mt-2 text-gray-600">Buy food, toys, and treats</p>
                </a>
                {#if user.role === 'admin'}
                    <a
                        href="/admin"
                        class="bg-white border border-gray-200 overflow-hidden shadow-sm rounded-lg p-6 hover:shadow-lg transition-shadow"
                    >
                        <div class="text-4xl mb-4">⚙️</div>
                        <h3 class="text-lg font-medium text-gray-900">Admin Panel</h3>
                        <p class="mt-2 text-gray-600">Manage pets and view logs</p>
                    </a>
                {/if}
            </div>
        </div>
    </div>
{/if}
