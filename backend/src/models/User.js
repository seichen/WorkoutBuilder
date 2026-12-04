import mongoose from 'mongoose';

export const EMAIL_COLLATION = { locale: 'en', strength: 2 };

// 1 indexed, like the exercise enums.
export const THEMES = {
  1: 'light',
  2: 'dark',
};

const userSchema = new mongoose.Schema(
    {
        fname: { type: String, required: true, trim: true, maxlength: 100 },
        lname: { type: String, required: true, trim: true, maxlength: 100 },
        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 100,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
        },
        // Admins may delete anything. Only set by src/make-admin.js, never from a request.
        is_admin: { type: Boolean, default: false },
        // Unset until they pick one, and the browser decides until then.
        // would normally do a preferences field, but this is a small project so it's fine
        theme: { type: Number, enum: Object.keys(THEMES).map(Number) },
        // Never loaded unless a query asks for it with .select('+passhash').
        passhash: { type: String, required: true, select: false },
    },
    {
        timestamps: true,
        // A freshly created document still holds the hash, so strip it from responses too.
        toJSON: { transform: (doc, ret) => { delete ret.passhash; return ret; } },
    },
);

userSchema.index({ email: 1 }, { unique: true, collation: EMAIL_COLLATION });

export const User = mongoose.model('User', userSchema);
