<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { isLoggedIn, logout, session } from './auth.js';
import AuthModal from './components/AuthModal.vue';

const showAuth = ref(false);

// Phones only: the tabs sit behind a menu button, which closes once you've moved on.
const menuOpen = ref(false);
const route = useRoute();
watch(() => route.fullPath, () => (menuOpen.value = false));
</script>

<template>
  <header @keydown.esc="menuOpen = false">
    <button
      type="button"
      class="menu-toggle"
      aria-label="Menu"
      aria-controls="main-nav"
      :aria-expanded="menuOpen"
      @click="menuOpen = !menuOpen"
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
    <nav id="main-nav" :class="{ open: menuOpen }" @click="menuOpen = false">
      <RouterLink v-if="isLoggedIn" to="/">Generator</RouterLink>
      <RouterLink to="/exercises">Exercises</RouterLink>
      <RouterLink to="/workouts">Workouts</RouterLink>
      <button v-if="isLoggedIn" type="button" class="menu-logout" @click="logout">Log out</button>
    </nav>
    <div class="account">
      <component
        :is="isLoggedIn ? 'div' : 'button'"
        :type="isLoggedIn ? undefined : 'button'"
        class="user"
        @click="isLoggedIn || (showAuth = true)"
      >
        <span class="avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
          </svg>
        </span>
        <span class="user-name">{{ isLoggedIn ? `${session.user.fname} ${session.user.lname}` : 'Log in' }}</span>
      </component>
      <button v-if="isLoggedIn" type="button" class="account-logout" @click="logout">Log out</button>
    </div>
  </header>
  <main>
    <RouterView />
  </main>
  <AuthModal v-if="showAuth" @close="showAuth = false" />
</template>
