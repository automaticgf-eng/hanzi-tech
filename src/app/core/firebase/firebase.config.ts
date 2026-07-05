import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Database, getDatabase } from 'firebase/database';
import { environment } from '../../../environments/environment';

const firebaseApp: FirebaseApp = getApps().length > 0 ? getApp() : initializeApp(environment.firebaseConfig);
export const firebaseAuth: Auth = getAuth(firebaseApp);
export const firebaseDatabase: Database = getDatabase(firebaseApp);
export { firebaseApp };