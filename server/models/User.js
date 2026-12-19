
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true },
    full_name: { type: String, required: true },
    username: { type: String, unique: true },
    bio: {
      type: String,
      default: "Hey there! I am using PingUp."
    },
    profile_picture: { type: String, default: "" },
    cover_photo: { type: String, default: "" },
    location: { type: String, default: "" },

    followers: [{ type: String, ref: "User" }],
    following: [{ type: String, ref: "User" }],
    connections: [{ type: String, ref: "User" }],
  },
  {
    timestamps: true,
    minimize: false
  }
);

// ==========================================
// DELETE CASCADE MIDDLEWARE
// ==========================================

userSchema.pre("findOneAndDelete", async function () {
  // Find the user being deleted
  const user = await this.model.findOne(this.getFilter());

  if (!user) return;

  const userId = user._id;

  // Delete all related data
  await Promise.all([

    // 1. Delete user's posts
    mongoose.model("Post").deleteMany({
      user: userId
    }),

    // 2. Delete user's stories
    mongoose.model("Story").deleteMany({
      user: userId
    }),

    // 3. Delete sent and received messages
    mongoose.model("Message").deleteMany({
      $or: [
        { from_user_id: userId },
        { to_user_id: userId }
      ]
    }),

    // 4. Delete all related connections
    mongoose.model("Connection").deleteMany({
      $or: [
        { from_user_id: userId },
        { to_user_id: userId }
      ]
    }),

    // 5. Remove user from other users' followers,
    // following, and connections arrays
    mongoose.model("User").updateMany(
      { _id: { $ne: userId } },
      {
        $pull: {
          followers: userId,
          following: userId,
          connections: userId
        }
      }
    ),

    // 6. Remove user from other users' story view_count
    mongoose.model("Story").updateMany(
      { user: { $ne: userId } },
      {
        $pull: {
          view_count: userId
        }
      }
    )

  ]);
});

// ==========================================
// CREATE USER MODEL
// ==========================================

const User = mongoose.model("User", userSchema);

export default User;
