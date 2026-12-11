# Privacy Policy

**BuiltGlory Customer App**

Effective date: 11 December 2026  
Last updated: 11 December 2026

This policy explains how Builtglory Technologies (“BuiltGlory”, “we”, “us”) handles personal data when you use the BuiltGlory mobile application for Android and iOS (the “App”) and the BuiltGlory website. The App is the customer application for searching, enquiring about, visiting, buying, and selling property. How you may use the Service is in the [Terms of Use](TERMS_OF_USE.md).

This is a draft prepared from how the App and the BuiltGlory API work. It is not legal advice. Complete every item marked **[COMPLETE BEFORE PUBLISHING]** before you show this policy to customers.

| Item still required | What to insert |
| --- | --- |
| Legal entity | Confirm the registered name. The product currently uses “Builtglory Technologies”. |
| Registered office | **[COMPLETE BEFORE PUBLISHING: full postal address]** |
| Grievance / data-protection contact | Name and designation of the person who handles privacy requests. Email and phone below are the published support contacts. |
| Hosting region | Confirm where MongoDB, Redis, and Amazon S3 store production data. |

**Support:** support@builtglory.com · +91 8667769670 · WhatsApp on the same number  
**Website:** https://www.builtglory.com  
**Grievance officer:** **[COMPLETE BEFORE PUBLISHING: name]** — write to support@builtglory.com with the subject “Privacy request”.

---

## 1. Who this policy covers

This policy covers people who install or use the App, including guests who browse without an account and customers who sign in to buy or sell.

Staff who use the BuiltGlory admin dashboard are covered by the dashboard privacy policy. The website is covered by the web app privacy policy. The same customer account is used on the App and on the website, and the same BuiltGlory systems store that account.

## 2. Data we collect

### 2.1 Account and identity

When you create or use an account we collect:

- mobile number, used to send a one-time password (OTP) by SMS;
- name, email, city, state, country, and profile photo, if you add them;
- whether you are using the App as a buyer, a seller, or both;
- your language preference (English or Tamil) and notification choices (SMS, WhatsApp, email, push, and in-app).

Sign-in is by phone OTP. The OTP message states that the code expires in 5 minutes. We do not ask you to set a password in the App.

### 2.2 Property, enquiry, and deal information

Depending on what you do in the App, we collect:

- searches, filters, saved properties, and properties you compare or share;
- enquiries, including your message and preferred contact method (phone, WhatsApp, or email);
- site-visit requests, dates, and visit status;
- requests for an NRI or remote video call, and the video platform used for that call (such as Zoom, Google Meet, Microsoft Teams, or WhatsApp);
- sell requests and listing details: property type, address, price, specifications, photos, and documents you upload;
- offers, negotiation messages, deal status, and registration progress;
- payment information you submit for a token or other deal payment. Payments are made outside the App by bank transfer, UPI, cheque, or cash. You may upload a payment proof for BuiltGlory staff to verify. We store the proof and the payment record. The App does not run a card or UPI checkout inside the screen.

### 2.3 Identity documents (KYC)

Before a listing can be approved or a sale can proceed, we may ask for identity documents such as PAN, Aadhaar, or passport, plus files you upload for that purpose. KYC files are stored as private documents. Staff with a KYC-review permission can open them. A seller’s KYC must be verified before BuiltGlory approves or activates that seller’s listing.

### 2.4 Location

If you allow it, the App can use your device location to set a location preference. You can instead choose a location manually. You can turn location use off in privacy settings. When you open directions, the App sends the property address or coordinates to Google Maps.

### 2.5 Device, session, and diagnostics

The App stores a device identifier and your session on the device so you can stay signed in and so we can send push notifications. Push notifications are delivered through Firebase Cloud Messaging. We receive a push token for that device.

We also process technical data needed to run the App: app version, API requests, and error information required to keep the service available and to investigate abuse.

### 2.6 Support

If you use help, call-back, live chat, or a support ticket, we keep the messages, the contact details you give, and the record of how the request was handled.

### 2.7 What we do not collect for advertising

The App does not sell personal data and does not include a third-party advertising network. Optional privacy controls in the product cover personalised content, sharing, analytics, and location. Those controls are stored with your preferences.

## 3. How we use personal data

We use personal data to:

- create and protect your account, send OTPs, and keep you signed in;
- show properties, save favourites, and run search;
- receive and progress buy enquiries, visits, video calls, offers, and sales;
- receive and progress sell requests and listings, including title, legal, and site checks that staff record before a listing is marked verified;
- verify KYC and payment proofs;
- send service messages about visits, offers, listings, and deals, and send updates by SMS, email, WhatsApp, or push when you have agreed to those updates;
- provide support and respond to privacy and deletion requests;
- detect misuse, enforce our Terms of Use, and meet tax, RERA, and other legal duties.

BuiltGlory staff see customer records in the admin dashboard only as needed for these purposes, under role permissions.

## 4. Consent and your choices

By creating an account you confirm that you have read this policy. The sign-up screen asks you to accept the Terms of Use and this policy. A separate choice covers updates by SMS or email. You can refuse marketing updates and still use the App for an active enquiry or deal. Service messages about an OTP, a visit, an offer, a payment, or your account can still be sent because the App cannot complete those steps without them.

You can change notification and privacy preferences in the App. You can withdraw consent for optional uses by changing those settings or by writing to support@builtglory.com. Withdrawal does not undo processing that already happened.

You must give KYC and deal documents if you want BuiltGlory to approve a listing or complete a transaction that requires them. If you do not, we can refuse that listing or that step of the deal.

## 5. Who we share data with

We share personal data with:

- **BuiltGlory staff and authorised contractors** who operate sales, acquisition, verification, support, and administration.
- **The other party to your transaction**, only as far as needed to arrange a visit, negotiation, or sale. BuiltGlory staff normally contact you. We do not publish your phone number on a public listing.
- **Service providers** that process data for us: SMS delivery for OTPs (Spear UC or the SMS vendor configured for production), email delivery, Amazon Web Services for file storage and, where enabled, email, Firebase for push notifications, and the database and cache operators that host the BuiltGlory API. They may process data only on our instructions for the App.
- **Video and map providers** when you join a scheduled video call or open directions. Those providers receive the information required to open the map or the call, under their own terms.
- **Professional advisers and authorities** when we need them for a dispute, fraud check, audit, or a legal duty, including information a RERA authority or a court requires.
- **A buyer of the business**, if BuiltGlory is reorganised or sold, in which case this policy continues to apply or you will be told about the change.

We do not sell personal data.

## 6. Where data is stored

The App talks to the BuiltGlory API. Account, property, enquiry, deal, and file records are stored in that system. Photos, KYC files, and payment proofs are stored in private object storage (Amazon S3 in production). Session and OTP data are kept in a short-lived store (Redis) separate from the main database.

KYC documents and payment proofs are not public files. Property photos that belong to a published listing can be shown in the App and on the website.

## 7. How long we keep data

| Data | How long |
| --- | --- |
| OTP | Until it expires (5 minutes) or is used, and for the short period needed to prevent abuse |
| Session on the device | Until you sign out, the refresh session ends (up to 30 days), or you remove the App |
| Account profile | While the account is active |
| Enquiries, visits, listings, deals, KYC, and payment records | For the life of the transaction and afterwards for as long as tax, RERA, contract, fraud-prevention, or dispute rules require |
| Support tickets | While we need them to resolve the request and keep a record of it |

### Account deletion

You can request deletion in the App. We schedule completion 30 days after the request. During those 30 days you can cancel the request. When the grace period ends, we replace your name with “Deleted User”, remove your email, phone number, profile photo, bank details, and push tokens, and deactivate the account.

We can keep deal, KYC, payment, and listing records that the law requires us to keep, even after the profile is anonymised. We can also refuse or delay deletion while a transaction, payment, or legal claim is still open, and we will tell you why.

## 8. Your rights

Subject to the Digital Personal Data Protection Act, 2023 and other Indian law that applies, you can ask us to:

- confirm whether we process your personal data and provide a summary of it;
- correct data that is wrong or incomplete;
- erase data when the law requires erasure;
- withdraw consent for optional processing;
- nominate someone to exercise your rights if you die or become unable to do so;
- raise a grievance with us and, if you remain unsatisfied, approach the Data Protection Board of India.

Write to support@builtglory.com. We may ask you to verify the phone number on the account before we act. We will respond within the time Indian law requires.

## 9. Children

The App is for people who can enter a property transaction. You must be at least 18 years old. We do not knowingly create accounts for children. If you believe a child has given us personal data, write to support@builtglory.com and we will delete that account data unless the law tells us to keep it.

## 10. Security

The App uses HTTPS to talk to the API. Access to customer records in the admin tools is limited by staff role. KYC and payment files are stored as private objects. No method of transmission or storage is free of risk. Please keep your phone and SMS inbox secure, because anyone who can read your OTP can sign in as you.

## 11. Third-party services

Google Maps, video-call products, app stores, and your mobile network operator are separate services. When you leave the App to open a map, a store, or a video call, that service’s privacy policy applies to what you do there.

## 12. Changes

If we change this policy, we will update the date at the top and publish the new text in the App under Terms & Privacy. If a change requires fresh consent, we will ask for it before we rely on that change.

## 13. Contact

Builtglory Technologies  
**[COMPLETE BEFORE PUBLISHING: registered office address]**  
Email: support@builtglory.com  
Phone / WhatsApp: +91 8667769670  
Grievance officer: **[COMPLETE BEFORE PUBLISHING: name]**
