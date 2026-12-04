<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { isLoggedIn, logout, session } from './auth.js';
import AuthModal from './components/AuthModal.vue';
import ToastStack from './components/ToastStack.vue';
import { theme, toggleTheme } from './theme.js';

const showAuth = ref(false);

// Phones only: the tabs sit behind a menu button, which closes once you've moved on.
const menuOpen = ref(false);
const route = useRoute();
watch(() => route.fullPath, () => {
  menuOpen.value = false;
  accountOpen.value = false;
});

// The profile dropdown closes on a click outside it or on Escape.
const accountOpen = ref(false);
const account = ref(null);
const profileButton = ref(null);
const closeOutside = (e) => account.value.contains(e.target) || (accountOpen.value = false);
onMounted(() => document.addEventListener('pointerdown', closeOutside));
onUnmounted(() => document.removeEventListener('pointerdown', closeOutside));

function closeAccount() {
  if (!accountOpen.value) return;
  accountOpen.value = false;
  profileButton.value.focus();
}

function onProfile() {
  if (isLoggedIn.value) accountOpen.value = !accountOpen.value;
  else showAuth.value = true;
}

function logOut() {
  accountOpen.value = false;
  logout();
}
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
      <RouterLink v-if="isLoggedIn" to="/history">History</RouterLink>
    </nav>
    <div ref="account" class="account" @keydown.esc="closeAccount">
      <button
        ref="profileButton"
        type="button"
        class="user"
        :aria-expanded="isLoggedIn ? accountOpen : undefined"
        @click="onProfile"
      >
        <span class="avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
          </svg>
        </span>
        <span class="user-name">{{ isLoggedIn ? `${session.user.fname} ${session.user.lname}` : 'Log in' }}</span>
      </button>
      <div v-if="isLoggedIn && accountOpen" class="account-menu">
        <button type="button" @click="toggleTheme">Switch to {{ theme === 'dark' ? 'light' : 'dark' }} mode</button>
        <button type="button" @click="logOut">Log out</button>
      </div>
    </div>
  </header>
  <main>
    <RouterView />
  </main>
  <AuthModal v-if="showAuth" @close="showAuth = false" />
  <ToastStack />
</template>
