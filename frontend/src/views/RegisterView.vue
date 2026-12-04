<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { register } from '../api.js';
import { startSession } from '../auth.js';

const route = useRoute();
const router = useRouter();
const form = reactive({ fname: '', lname: '', email: '', password: '' });
const confirmation = ref('');
const error = ref('');
const saving = ref(false);

async function submit() {
  error.value = '';
  if (form.password !== confirmation.value) {
    error.value = 'Passwords do not match';
    return;
  }
  saving.value = true;
  try {
    startSession(await register(form));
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
    <h2>Create an account</h2>
    <form @submit.prevent="submit">
      <div class="row">
        <label>
          First name
          <input v-model="form.fname" autocomplete="given-name" required maxlength="100" />
        </label>
        <label>
          Last name
          <input v-model="form.lname" autocomplete="family-name" required maxlength="100" />
        </label>
      </div>
      <label>
        Email
        <input v-model="form.email" type="email" autocomplete="email" required maxlength="100" />
      </label>
      <label>
        Password (8 to 128 characters)
        <input v-model="form.password" type="password" autocomplete="new-password" required minlength="8" maxlength="128" />
      </label>
      <label>
        Confirm password
        <input v-model="confirmation" type="password" autocomplete="new-password" required maxlength="128" />
      </label>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" :disabled="saving">Register</button>
    </form>
    <p class="muted">
      Already registered? <RouterLink :to="{ path: '/login', query: route.query }">Log in</RouterLink>
    </p>
  </section>
</template>
