import bcrypt from 'bcrypt';
import logger from '#config/logger.js';
import { users } from '#models/user.model.js';
import { eq } from 'drizzle-orm';
import { db } from '#config/database.js';

// Configurable bcrypt rounds: lower for dev, higher for production
const BCRYPT_ROUNDS = parseInt(
  process.env.BCRYPT_ROUNDS ||
    (process.env.NODE_ENV === 'production' ? '12' : '10'),
  10
);

export const hashPassword = async password => {
  try {
    return await bcrypt.hash(password, BCRYPT_ROUNDS);
  } catch (e) {
    logger.error('Error hashing the password', { error: e.message });
    throw new Error('Error hashing the password');
  }
};

export const comparePassword = async (password, hash) => {
  try {
    return await bcrypt.compare(password, hash);
  } catch (e) {
    logger.error('Error comparing password', { error: e.message });
    throw new Error('Error comparing password');
  }
};

export const authenticateUser = async ({ email, password }) => {
  try {
    // Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    logger.info('User authenticated successfully', { email: user.email });

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  } catch (e) {
    logger.error('Error authenticating user', { error: e.message, email });
    throw e;
  }
};

export const createUser = async ({ name, email, password, role = 'user' }) => {
  try {
    // Check if user exists
    const existingUser = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser.length > 0) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await hashPassword(password);

    const [newUser] = await db
      .insert(users)
      .values({
        name,
        email,
        password: passwordHash,
        role,
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        created_at: users.created_at,
      });

    logger.info('User created successfully', { email: newUser.email });
    return newUser;
  } catch (e) {
    logger.error('Error creating user', { error: e.message, email });
    throw e;
  }
};
