<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { login } from '../api.js';
import { startSession } from '../auth.js';

const route = useRoute();
const router = useRouter();
const form = reactive({ email: '', password: '' });
const error = ref('');
const saving = ref(false);

async function submit() {
  error.value = '';
  saving.value = true;
  try {
    startSession(await login(form));
    router.push(String(route.query.redirect ?? '/'));
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section class="card auth">
    <h2>Log in</h2>
    <form @submit.prevent="submit">
      <label>
        Email
        <input v-model="form.email" type="email" autocomplete="email" required maxlength="100" />
      </label>
      <label>
        Password
        <input v-model="form.password" type="password" autocomplete="current-password" required maxlength="128" />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" :disabled="saving">Log in</button>
    </form>
    <p class="muted">
      No account? <RouterLink :to="{ path: '/register', query: route.query }">Register</RouterLink>
    </p>
  </section>
</template>
