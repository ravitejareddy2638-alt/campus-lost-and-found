# CAMPUS LOST AND FOUND PORTAL

## Sai University — School of Computing and Data Science

**B.Tech Computer Science | Academic Year 2026–2027**  
**Web Technology and Internet Programming — Individual Project**

| Student detail | Value |
|---|---|
| Student name | [Enter name] |
| Registration number | [Enter registration number] |
| Programme / section | [Enter details] |
| Course instructor | [Enter name] |
| Project title | Campus Lost and Found Portal |
| Submission date | 30 November 2026 |

> **Formatting note:** This is a content draft based on the assignment brief. Apply the exact cover page, declarations, typography, margins, page order, and approval/signature pages from the official Sai University report template before submission.

## Abstract

Campus Foundry is a responsive, database-driven lost and found portal for a university community. It enables signed-in students to publish lost or found reports, search current listings, submit claims, and follow claim outcomes. Listing owners review claims, while an administrator can review basic platform statistics and listings. The application uses semantic HTML, responsive CSS, browser-side JavaScript and Fetch, an Express REST API, MongoDB persistence, password hashing, session authentication, and role-based authorization. A similar-listing alert is included as the additional feature. The project includes ten seed listings and a Postman collection for API verification.

## 1. Introduction and problem statement

Students regularly lose belongings in shared campus spaces. A person who finds an item may not know its owner or a trusted channel for reporting it. Foundry provides one searchable campus board for lost and found reports and a controlled claim process that lets the listing owner verify a claimant.

### 1.1 Objectives

- Provide one place to report both lost and found items.
- Let visitors search by keyword and filter by type, category, and campus location.
- Authenticate users and restrict listing and claim actions to authorized people.
- Let item owners review claims and update the recovery status.
- Persist user, listing, and claim data in MongoDB.
- Demonstrate the application through a responsive UI, REST APIs, and Postman.

### 1.2 Scope

The portal covers account registration, sign in/out, item reports, public browsing, filters, claims, owner review, user dashboards, and an admin overview. The initial version accepts an optional HTTPS image URL. It does not provide private messaging, email notifications, or direct file upload.

## 2. Requirements

### 2.1 Functional requirements

Users can create accounts, sign in, publish reports, search listings, submit one claim per listing, view their own activity, and close their own listings. Owners can approve or reject claims. Admins can view listing data and aggregate counts.

### 2.2 Non-functional requirements

The interface is responsive and uses semantic page structure. The API validates inputs, returns JSON errors, hashes passwords, uses HTTP-only same-site session cookies, limits authentication attempts, and checks ownership/role permissions. MongoDB provides persistence across server restarts.

## 3. System design

### 3.1 Architecture

The browser loads static HTML, CSS, and JavaScript from Express. The JavaScript calls JSON REST endpoints with Fetch. Express validates requests, applies authentication and authorization middleware, and reads/writes MongoDB through Mongoose. Express sessions are stored in MongoDB.

```text
Student browser
  ├─ HTML5 / CSS3 / ES6 modules-in-page / Fetch API
  └─ HTTPS JSON REST API (Express)
       ├─ Session authentication + authorization middleware
       └─ Mongoose models
            └─ MongoDB (Users, Items, Claims)
```

### 3.2 Main data model

| Entity | Important fields | Relationships |
|---|---|---|
| User | name, email, password hash, role | Owns listings; submits claims |
| Item | title, type, category, description, location, date, image URL, status | Belongs to owner; has claims |
| Claim | item, claimant, message, status | References one item and one user; item/claimant pair is unique |

Listing statuses are Open, Claim pending, Returned, and Closed. Claim statuses are Pending, Approved, and Rejected.

### 3.3 API design

The API is grouped into `/api/auth`, `/api/items`, `/api/claims`, `/api/dashboard`, and `/api/admin`. Public reads return listings. Create, update, delete, and claim operations use session checks; owner-only and admin checks protect management operations. See the README for the full endpoint table.

## 4. Implementation

### 4.1 Frontend

`public/index.html` provides semantic header, navigation, main, section, form, and footer regions. `public/styles.css` supplies responsive layouts and mobile breakpoints. `public/app.js` handles search/filter events, form validation, modal flows, Fetch requests, escaping of dynamic text, listing cards, and dashboard rendering.

### 4.2 Backend

`server.js` creates the Express app, connects to MongoDB, serves the frontend, and defines REST routes. Async route handling passes errors to a common handler. Validation failures return 400, unauthenticated access returns 401, forbidden access returns 403, missing items return 404, and duplicate/conflicting operations return 409.

### 4.3 Security

Passwords are hashed with bcrypt. Session cookies are HTTP-only and same-site; production cookies are secure. Helmet sets security headers, authentication routes have a rate limit, and protected routes verify the signed-in user and listing ownership. Environment secrets are kept outside source control.

### 4.4 Additional feature: possible duplicate alert

After a report is created, the API looks for up to three open listings with a similar title, category, and location. The UI tells the reporting user when possible matches exist. This may reduce duplicate posts and help the user find an existing report.

## 5. Database and sample data

MongoDB stores users, items, claims, and sessions. Mongoose schemas define required fields, limits, enumerated values, and a unique item/claimant index. `npm run seed` inserts ten sample listings when the item collection is empty. The seed account is for local demonstration only and must be changed or removed before a public deployment.

## 6. Testing

The Postman collection at `postman/Campus-Lost-and-Found.postman_collection.json` includes API health, listing retrieval, invalid registration, registration, login, listing creation, item retrieval, invalid listing input, listing update, claim submission, unauthorized claim access, and logout. Run the collection against a connected MongoDB instance and attach the actual Collection Runner report and request/response screenshots here.

| Test area | Expected result |
|---|---|
| API health | HTTP 200 and database connected |
| Invalid registration | HTTP 400 |
| Registration and login | HTTP 201/200 and session cookie |
| Listing create/retrieve/update | HTTP 201/200 with stored listing data |
| Invalid listing | HTTP 400 |
| Claim submission | HTTP 201 for an eligible item |
| Unauthorized claim | HTTP 401 |
| Logout | HTTP 200 and session cleared |

**Evidence to insert:** [Postman Collection Runner screenshot] [Successful create/list screenshot] [Invalid input screenshot] [Unauthorized access screenshot] [Claim submission/review screenshot].

## 7. Results and screenshots

The implemented screens include a responsive home/search view, item report modal, authentication modal, claim modal, user dashboard, and admin overview. Capture screenshots from the running application and place them below with figure numbers and short captions.

- Figure 1: Home page and recent reports — [insert screenshot]
- Figure 2: Search and category/location filters — [insert screenshot]
- Figure 3: Report item form — [insert screenshot]
- Figure 4: Claim and claim status dashboard — [insert screenshot]
- Figure 5: Admin dashboard — [insert screenshot]

**Deployment result:** [Insert deployed application URL and date verified.]  
**Repository:** [Insert public/private GitHub repository URL.]  
**Postman evidence:** [Insert evidence location or appendix page.] 

## 8. Limitations and future enhancements

Images are linked by HTTPS URL rather than uploaded to managed storage. Email notifications and private owner/claimant messaging are not implemented. Future work could add campus building metadata, image uploads with moderation, email notifications, pagination, and audit logs.

## 9. Conclusion

Foundry demonstrates a full-stack lost and found workflow using browser technologies, Express REST APIs, MongoDB persistence, authentication, authorization, and Postman testing. It gives campus users one searchable place to report items and provides a claim-review path for returning found belongings. The deployed instance, screenshots, Postman run evidence, and official-template formatting must be completed with the student’s environment and details.

## References

1. Node.js documentation, https://nodejs.org/docs/ (accessed 30 November 2026).
2. Express documentation, https://expressjs.com/ (accessed 30 November 2026).
3. MongoDB documentation, https://www.mongodb.com/docs/ (accessed 30 November 2026).
4. Mongoose documentation, https://mongoosejs.com/docs/ (accessed 30 November 2026).
5. MDN Web Docs, HTML, CSS, and JavaScript references, https://developer.mozilla.org/ (accessed 30 November 2026).

## AI-use disclosure

Draft disclosure: “AI assistance was used to help scaffold and review parts of the application and documentation. I reviewed the code, configured and tested the application, and can explain the submitted implementation.” The student must revise this statement to accurately describe their own use, review, and the applicable course policy.
