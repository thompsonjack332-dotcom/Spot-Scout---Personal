
function ProfilePage({ user, onBackClick }) {
  return (
    <main className="profile-page">
      <h1>User Profile</h1>
      <button type="button" onClick={onBackClick}>
         Back to Main Page
      </button>

      <p>
        <strong>Name:</strong> {user.name}
      </p>

      <p>
        <strong>Email:</strong> {user.email}
      </p>
    </main>
  );
}

export default ProfilePage;
