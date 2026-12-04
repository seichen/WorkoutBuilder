<script setup>
import { useRoute } from 'vue-router';
import { isLoggedIn, logout, session } from './auth.js';

const route = useRoute();

// Where to come back to after logging in. Kept as is when already on an auth screen.
const returnQuery = () => (route.meta.guestOnly ? route.query : { redirect: route.fullPath });
</script>

<template>
  <header>
    <h1>Workout Builder</h1>
    <nav>
      <RouterLink to="/">Builder</RouterLink>
      <RouterLink to="/exercises">Exercises</RouterLink>
      <template v-if="!isLoggedIn">
        <RouterLink :to="{ path: '/login', query: returnQuery() }">Log in</RouterLink>
        <RouterLink :to="{ path: '/register', query: returnQuery() }">Register</RouterLink>
      </template>
    </nav>
    <div v-if="isLoggedIn" class="account">
      <span class="muted">{{ session.user.fname }} {{ session.user.lname }}</span>
      <button type="button" @click="logout">Log out</button>
    </div>
  </header>
  <main>
    <RouterView />
  </main>
</template>
