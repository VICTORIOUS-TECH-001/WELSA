// Firebase client setup for WALSA sign-in (email and password, and Google).
// These web config values identify the Firebase project. They are not secret.
// Access is controlled by the Firebase console settings and by the API, which
// verifies every sign-in token.

import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'

export const firebaseConfig = {
  apiKey: 'AIzaSyAjlLl_lvwCl1tvg5XjRT-TMhIObjkOCBQ',
  authDomain: 'walsf-4aff0.firebaseapp.com',
  projectId: 'walsf-4aff0',
  storageBucket: 'walsf-4aff0.firebasestorage.app',
  messagingSenderId: '84366427130',
  appId: '1:84366427130:web:5718d7ddec03e4e41c5a43',
  measurementId: 'G-ECHF2ZJPD2'
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

// Analytics only runs where the browser supports it.
isSupported()
  .then((ok) => {
    if (ok) getAnalytics(app)
  })
  .catch(() => undefined)
