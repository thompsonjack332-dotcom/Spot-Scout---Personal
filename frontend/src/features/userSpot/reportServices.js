
export const reportServices = {
  auth: {
    async isOwner(user) {
      if (!user?.userID) return false;

      const response = await fetch("/api/session", {
        credentials: "same-origin"
      });

      if (!response.ok) return false;

      const session = await response.json();

      return session.authenticated &&
        session.userId === user.userID;
    }
  },

  reportReview: {
    async getReports() {
      try {
        const response = await fetch("/api/reports", {
          credentials: "same-origin"
        });

        if (!response.ok) return null;
        return response.json();
      } catch {
        return null;
      }
    },

    async markResolved(reportID) {
      try {
        const response = await fetch(
          `/api/reports/${encodeURIComponent(reportID)}`,
          {
            method: "PATCH",
            credentials: "same-origin"
          }
        );

        return response.ok;
      } catch {
        return false;
      }
    }
  }
};
