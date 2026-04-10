<script lang="ts">
    import { onMount } from 'svelte';
    import type { SafeUser } from '$lib/types';

    let user: SafeUser | null = null;
    let loading = false;
    let error = '';
    let success = '';

    const items = [
        { id: 'food', name: 'Pet Food', price: 5, icon: '🍖' },
        { id: 'toy', name: 'Pet Toy', price: 10, icon: '🧸' },
        { id: 'treat', name: 'Pet Treat', price: 5, icon: '🦴' }
    ];

    async function buyItem(itemId: string, price: number) {
        if (!user) {
            window.location.href = '/login';
            return;
        }

        if (user.budget < price) {
            error = 'Not enough coins!';
            setTimeout(() => error = '', 3000);
            return;
        }

        loading = true;
        error = '';
        success = '';

        try {
            const response = await fetch('/api/shop', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: user.id,
                    itemId,
                    price
                })
            });

            if (!response.ok) {
                const data = await response.json();
                error = data.message || 'Failed to purchase item';
                return;
            }

            const updatedUser = await response.json();
            user = updatedUser;
            localStorage.setItem('user', JSON.stringify(updatedUser));
            success = 'Item purchased successfully!';
            setTimeout(() => success = '', 3000);
        } catch (e) {
            error = 'Failed to purchase item';
        } finally {
            loading = false;
        }
    }

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (!storedUser) {
            window.location.href = '/login';
            return;
        }
        user = JSON.parse(storedUser);
    });
</script>

<div class="container">
    <h1 class="text-3xl font-bold mb-6">Pet Shop</h1>

    {#if error}
        <div class="mb-4 p-4 bg-red-100 text-red-700 rounded">{error}</div>
    {/if}

    {#if success}
        <div class="mb-4 p-4 bg-green-100 text-green-700 rounded">{success}</div>
    {/if}

    {#if user}
        <div class="mb-6">
            <p class="text-xl">Your Balance: ${user.budget}</p>
            <p class="text-gray-600">Your Inventory:</p>
            <ul class="list-disc list-inside">
                {#each Object.entries(user.inventory) as [item, count]}
                    <li>{items.find(i => i.id === item)?.name || item}: {count}</li>
                {/each}
            </ul>
        </div>
    {/if}

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {#each items as item}
            <div class="card">
                <div class="text-4xl mb-4">{item.icon}</div>
                <h2 class="text-xl font-semibold">{item.name}</h2>
                <p class="text-gray-600 mb-4">${item.price}</p>
                <button
                    class="btn w-full"
                    on:click={() => buyItem(item.id, item.price)}
                    disabled={loading || (user && user.budget < item.price)}
                >
                    {#if loading}
                        Loading...
                    {:else if user && user.budget < item.price}
                        Not enough coins
                    {:else}
                        Buy
                    {/if}
                </button>
            </div>
        {/each}
    </div>
</div>

<style>
    .card {
        background: white;
        padding: 1.5rem;
        border-radius: 0.5rem;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        text-align: center;
    }

    .btn {
        display: inline-block;
        padding: 0.5rem 1rem;
        border-radius: 0.375rem;
        background-color: #4f46e5;
        color: white;
        cursor: pointer;
    }

    .btn:hover:not(:disabled) {
        background-color: #4338ca;
    }

    .btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
</style>
