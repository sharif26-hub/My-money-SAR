My Money SAR - mobile number registration update

Registration:
- Email
- Password
- Mobile number (saved to Firestore; no OTP)

Login:
- Email and password only

Important:
Open this app from an HTTPS hosting URL (for example Firebase Hosting), not directly as file:///index.html.
Firebase Authentication and Firestore must be enabled in the Firebase project.
Firestore rules must allow users/{uid}/... only when request.auth.uid == uid.
The mobile number is stored at users/{uid}/profile/info.
