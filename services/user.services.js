const { comparePasswords, hashPassword } = require("../middleware/bcrypt");
const { createToken } = require("../middleware/JWT.JS");
const { User } = require("../model");
const { sendOTPEmail } = require("../middleware/email");

const otpExpiryMinutes = 3;
const otpExpiryTime = new Date(Date.now() + otpExpiryMinutes * 60 * 1000);


const createUser = async (body) => {
    try {
        const { email } = body;

        // Check if user already exists
        const existingUser = await User.findOne({ where: { email } });

        if (existingUser) {
            // If user is already verified, they should login instead
            if (existingUser.isVerified) {
                throw new Error("An account with this email already exists. Please login instead.");
            }

            // If OTP exists and hasn't expired, inform user to check their email
            if (existingUser.otp && existingUser.otpExpiryTime && existingUser.otpType === 'registration') {
                const currentTime = new Date();
                const expiryTime = new Date(existingUser.otpExpiryTime);

                if (currentTime < expiryTime) {
                    const remainingMinutes = Math.ceil((expiryTime - currentTime) / 60000);
                    return {
                        success: true,
                        message: `A verification code was already sent to your email. Please check your inbox. The code will expire in ${remainingMinutes} minute(s).`,
                        requiresVerification: true
                    };
                }
            }

            // OTP expired or doesn't exist - send new OTP
            const otp = Math.floor(1000 + Math.random() * 9000);
            await sendOTPEmail(email, otp, 'registration');

            existingUser.otp = otp.toString();
            existingUser.otpExpiryTime = otpExpiryTime;
            existingUser.otpType = 'registration';
            await existingUser.save();

            return {
                success: true,
                message: "A new verification code has been sent to your email. Please check your inbox.",
                requiresVerification: true
            };
        }

        // Create new user
        const newUser = await User.create(body);
        const otp = Math.floor(1000 + Math.random() * 9000);

        await sendOTPEmail(email, otp, 'registration');

        newUser.otp = otp.toString();
        newUser.otpExpiryTime = otpExpiryTime;
        newUser.otpType = 'registration';
        await newUser.save();

        return {
            success: true,
            message: "Verification code has been sent to your email.",
            requiresVerification: true
        };
    } catch (error) {
        console.error("Error in createUserService:", error.message);
        throw error;
    }
};

// Verify OTP and return token
const verifyOTP = async (email, verificationCode) => {
    try {
        // Validate input parameters
        if (!email || !verificationCode) {
            throw new Error("Email and verification code are required.");
        }

        const user = await User.findOne({ where: { email } });
        if (!user) {
            throw new Error("No account found with this email address.");
        }

        // Check if already verified (for registration OTP)
        if (user.isVerified && user.otpType === 'registration') {
            throw new Error("Your account is already verified. Please login to continue.");
        }

        // Check if OTP exists
        if (!user.otp || !user.otpExpiryTime) {
            throw new Error("No verification code found. Please request a new code.");
        }

        // Check if OTP is expired
        const currentTime = new Date();
        const expiryTime = new Date(user.otpExpiryTime);

        if (currentTime > expiryTime) {
            throw new Error("Your verification code has expired. Please request a new code.");
        }

        // Verify OTP
        if (Number(user.otp) !== Number(verificationCode)) {
            throw new Error("Invalid verification code. Please check and try again.");
        }

        // Clear OTP and mark as verified (for registration)
        user.otp = null;
        user.otpExpiryTime = null;
        const otpType = user.otpType;
        user.otpType = null;

        if (otpType === 'registration') {
            user.isVerified = true;
        }

        await user.save();

        // Generate token
        const token = createToken(user.id);

        return {
            success: true,
            message: otpType === 'registration'
                ? "Email verified successfully."
                : "Verification successful! You can now reset your password.",
            ...(otpType === 'registration' && {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                }
            })
        };
    } catch (error) {
        console.error("Error in verifyOTP:", error.message);
        throw error;
    }
};

// Resend OTP
const resendOTP = async (email, type = 'registration') => {
    try {
        if (!email) {
            throw new Error("Email is required.");
        }

        const user = await User.findOne({ where: { email } });

        if (!user) {
            throw new Error("No account found with this email address.");
        }

        // For registration OTP
        if (type === 'registration' && user.isVerified) {
            throw new Error("Your account is already verified. Please login to continue.");
        }

        // For forgot password OTP
        if (type === 'forgot-password' && !user.isVerified) {
            throw new Error("Please verify your email first before resetting your password.");
        }

        // Check if recent OTP is still valid
        if (user.otpExpiryTime) {
            const currentTime = new Date();
            const expiryTime = new Date(user.otpExpiryTime);

            if (currentTime < expiryTime) {
                const remainingMinutes = Math.ceil((expiryTime - currentTime) / 60000);
                throw new Error(`A verification code was recently sent. Please wait ${remainingMinutes} minute(s) before requesting a new code.`);
            }
        }

        // Generate and send new OTP
        const otp = Math.floor(1000 + Math.random() * 9000);
        await sendOTPEmail(email, otp, type);

        user.otp = otp.toString();
        user.otpExpiryTime = new Date(Date.now() + 3 * 60 * 1000);
        user.otpType = type;
        await user.save();

        return {
            success: true,
            message: "A new verification code has been sent to your email."
        };
    } catch (error) {
        console.error("Error in resendOTP:", error.message);
        throw error;
    }
};

// Forgot Password - Send OTP
const forgotPassword = async (email) => {
    try {
        if (!email) {
            throw new Error("Email is required.");
        }

        const user = await User.findOne({ where: { email } });

        if (!user) {
            // Security: Don't reveal if email exists or not
            return {
                success: true,
                message: "If an account exists with this email, you will receive a password reset code shortly."
            };
        }

        // Check if user is verified
        if (!user.isVerified) {
            throw new Error("Please verify your email first. Check your inbox for the verification code.");
        }

        // Check if recent OTP is still valid
        if (user.otp && user.otpExpiryTime && user.otpType === 'forgot-password') {
            const currentTime = new Date();
            const expiryTime = new Date(user.otpExpiryTime);

            if (currentTime < expiryTime) {
                const remainingMinutes = Math.ceil((expiryTime - currentTime) / 60000);
                return {
                    success: true,
                    message: `A password reset code was already sent to your email. The code will expire in ${remainingMinutes} minute(s).`
                };
            }
        }

        const otp = Math.floor(1000 + Math.random() * 9000);
        await sendOTPEmail(email, otp, 'forgot-password');

        user.otp = otp.toString();
        user.otpExpiryTime = new Date(Date.now() + 3 * 60 * 1000);
        user.otpType = 'forgot-password';
        await user.save();

        return {
            success: true,
            message: "A password reset code has been sent to your email."
        };
    } catch (error) {
        console.error("Error in forgotPassword:", error.message);
        throw error;
    }
};

// Reset Password
const resetPassword = async (email, newPassword, confirmPassword) => {
    try {
        if (!email || !newPassword || !confirmPassword) {
            throw new Error("Email, new password, and confirm password are required.");
        }

        if (newPassword !== confirmPassword) {
            throw new Error("Passwords do not match.");
        }

        // Validate password strength (add your own rules)
        if (newPassword.length < 8) {
            throw new Error("Password must be at least 8 characters long.");
        }

        const user = await User.findOne({ where: { email } });

        if (!user) {
            throw new Error("No account found with this email address.");
        }

        // Check if OTP type is forgot-password
        if (user.otpType !== 'forgot-password') {
            throw new Error("Invalid password reset request.");
        }

        // Hash the new password
        const hashedPassword = await hashPassword(newPassword);

        // Update password and clear OTP
        user.password = hashedPassword;
        user.otp = null;
        user.otpExpiryTime = null;
        user.otpType = null;
        await user.save();

        return {
            success: true,
            message: "Password reset successfully! You can now login with your new password."
        };
    } catch (error) {
        console.error("Error in resetPassword:", error.message);
        throw error;
    }
};

// Login the user
const loginUser = async (body) => {
    try {
        const { email, password } = body;

        if (!email || !password) {
            throw new Error("Email and password are required.");
        }

        const user = await User.findOne({ where: { email } });

        if (!user) {
            throw new Error("Invalid email");
        }

        // Check if email is verified
        if (!user.isVerified) {
            throw new Error("Please verify your email before logging in. Check your inbox for the verification code.");
        }

        // Verify password
        const isMatch = await comparePasswords(password, user.password);
        if (!isMatch) {
            throw new Error("Invalid password.");
        }

        // Generate token
        const token = createToken(user.id);

        return {
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
            }
        };
    } catch (error) {
        console.error("Error in loginUser:", error.message);
        throw error;
    }
};

// Get all users
const getAllUsers = async () => {
    try {
        const users = await User.findAll();
        return users;
    } catch (error) {
        console.error("Error in getAllUsers:", error.message);
        throw new Error("Failed to retrieve users");
    }
};

// Get user by ID
const getUserById = async (id) => {
    try {
        const user = await User.findByPk(id);
        if (!user) {
            throw new Error("User not found");
        }
        return user;
    } catch (error) {
        console.error("Error in getUserById:", error.message);
        throw new Error("Failed to retrieve user: " + error.message);
    }
};

// Delete user by ID
const deleteUserById = async (id) => {
    try {
        const user = await User.findByPk(id);
        if (!user) {
            throw new Error("User not found");
        }
        await user.destroy();
        return { message: "User deleted successfully" }; // Return success message
    } catch (error) {
        console.error("Error in deleteUserById:", error.message);
        throw new Error("Failed to delete user: " + error.message);
    }
};

// Delete all users
const deleteAllUsers = async () => {
    try {
        await User.destroy({ where: {} });
        return { message: "All users deleted successfully" };
    } catch (error) {
        console.error("Error in deleteAllUsers:", error.message);
        throw new Error("Failed to delete users: " + error.message);
    }
};

// Update user
const updateUser = async (id, body) => {
    try {
        const user = await User.findByPk(id);
        if (!user) {
            throw new Error("User not found");
        }
        await user.update(body);
        return { message: "User updated successfully" };
    } catch (error) {
        console.error("Error in updateUser:", error.message);
        throw new Error("Failed to update user: " + error.message);
    }
};



module.exports = {
    createUser,
    loginUser,
    getAllUsers,
    getUserById,
    deleteUserById,
    verifyOTP,
    resendOTP,
    forgotPassword,
    resetPassword,
    deleteAllUsers,
    updateUser
};
