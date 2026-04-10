<script lang="ts">
    import { onMount } from 'svelte';
    import type { SafeUser } from '$lib/types';
    import '../app.css';

    let user: SafeUser | null = null;

    onMount(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            user = JSON.parse(storedUser);
        }
    });

    function handleLogout() {
        localStorage.removeItem('user');
        user = null;
        window.location.href = '/login';
    }
</script>

<div class="app animate-fade-in">
    <nav class="nav">
        <div class="container">
            <div class="nav-content">
                <div class="nav-left">
                    <a href="/" class="nav-brand">🐾 Pet Adoption</a>
                    <div class="nav-links">
                        {#if user}
                            <a href="/dashboard" class="nav-link">
                                <span>🏠</span> My Pets
                            </a>
                        {/if}
                        <a href="/pets" class="nav-link">
                            <span>🐕</span> Browse Pets
                        </a>
                        {#if user?.role === 'admin'}
                            <a href="/admin" class="nav-link">
                                <span>⚙️</span> Admin
                            </a>
                        {/if}
                        <a href="/shop" class="nav-link">
                            <span>🛍️</span> Shop
                        </a>
                    </div>
                </div>
                <div class="nav-right">
                    {#if user}
                        <div class="user-info">
                            <div class="user-details">
                                <span class="text-sm text-gray-600">Welcome,</span>
                                <span class="font-bold">{user.name}</span>
                            </div>
                            <div class="budget rounded-full bg-secondary-50 px-3 py-1">
                                <span class="text-sm text-secondary-700">
                                    💰 {user.budget} coins
                                </span>
                            </div>
                            <button
                                on:click={handleLogout}
                                class="btn text-red-600 hover:bg-red-50"
                            >
                                <span>🚪</span> Logout
                            </button>
                        </div>
                    {:else}
                        <a href="/login" class="btn btn-primary">
                            <span>👋</span> Login
                        </a>
                    {/if}
                </div>
            </div>
        </div>
    </nav>

    <main class="container">
        <div class="content">
            <slot />
        </div>
    </main>
</div>

<style>
    .app {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
    }

    .nav-left {
        display: flex;
        align-items: center;
        gap: 2rem;
    }

    .nav-right {
        display: flex;
        align-items: center;
    }

    .user-info {
        display: flex;
        align-items: center;
        gap: 1.5rem;
    }

    .user-details {
        display: flex;
        flex-direction: column;
        line-height: 1.2;
    }

    .content {
        padding: 2rem 0;
        flex: 1;
    }

    :global(.bg-secondary-50) {
        background-color: #ecfdf5;
    }

    :global(.text-secondary-700) {
        color: #047857;
    }

    :global(.hover\:bg-red-50:hover) {
        background-color: #fef2f2;
    }
</style>
