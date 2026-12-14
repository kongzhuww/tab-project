import { reactive } from 'vue';

// Presentation/ephemeral status only: never backed up as document data.
export const officeModuleState = reactive({ visible: false, dirty: false, saving: false, loading: false });
