import { createApp } from 'vue';
import '../styles/base.css';
import OfficeApp from './OfficeApp.vue';

const root = document.getElementById('office-root');
if (root) createApp(OfficeApp).mount(root);
