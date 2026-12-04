<script setup>
import { ref } from 'vue';
import { isLoggedIn, logout, session } from './auth.js';
import AuthModal from './components/AuthModal.vue';

const showAuth = ref(false);
</script>

<template>
  <header>
    <nav>
      <RouterLink to="/">Generator</RouterLink>
      <RouterLink to="/exercises">Exercises</RouterLink>
      <RouterLink to="/workouts">Workouts</RouterLink>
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
        {{ isLoggedIn ? `${session.user.fname} ${session.user.lname}` : 'Log in' }}
      </component>
      <button v-if="isLoggedIn" type="button" @click="logout">Log out</button>
    </div>
  </header>
  <main>
    <RouterView />
  </main>
  <AuthModal v-if="showAuth" @close="showAuth = false" />
</template>
