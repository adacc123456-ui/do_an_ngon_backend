import { GET_DB } from "~/config/mongodb";
import { ObjectId } from "mongodb";

const USERS_COLLECTION = "users";

const buildCollection = () => GET_DB().collection(USERS_COLLECTION);

const normalizeEmail = (email) => (email ? email.trim().toLowerCase() : null);
const normalizePhone = (phone) =>
  phone ? phone.replace(/[^0-9+]/g, "").replace(/^0+/, "0") : null;

const createUser = async (payload) => {
  const now = new Date();
  const document = {
    name: payload.name,
    email: payload.email || null,
    emailNormalized: normalizeEmail(payload.email),
    phone: payload.phone || null,
    phoneNormalized: normalizePhone(payload.phone),
    passwordHash: payload.passwordHash,
    role: payload.role || "user",
    avatarUrl: payload.avatarUrl || null,
    preferences: payload.preferences || {
      favoriteCuisines: [],
      dietaryRestrictions: [],
      notifications: {
        email: true,
        sms: true,
        push: true
      }
    },
    emailVerified: payload.emailVerified ?? false,
    phoneVerified: payload.phoneVerified ?? false,
    addresses: [],
    defaultAddressId: null,
    managedRestaurants: Array.isArray(payload.managedRestaurants)
      ? payload.managedRestaurants.map((id) => new ObjectId(String(id)))
      : [],
    security: {
      lastPasswordChangedAt: null,
      verificationAttempts: 0,
      passwordResetRequestedAt: null
    },
    tokens: {
      access: {
        token: "",
        expires: now
      },
      refresh: {
        token: "",
        expires: now
      }
    },
    metrics: {
      totalOrders: 0,
      totalReviews: 0,
      lifetimeSpend: 0,
      lastOrderAt: null
    },
    lastLoginAt: null,
    isActive: true,
    createdAt: now,
    updatedAt: now
  };

  const result = await buildCollection().insertOne(document);
  return {
    _id: result.insertedId,
    ...document
  };
};

const findById = async (id, options = {}) => {
  return buildCollection().findOne(
    { _id: new ObjectId(String(id)) },
    options.includeSensitive
      ? {}
      : {
        projection: {
          passwordHash: 0,
          "tokens.access.token": 0,
          "tokens.refresh.token": 0
        }
      }
  );
};

const findByEmail = async (email, options = {}) => {
  return buildCollection().findOne(
    { emailNormalized: normalizeEmail(email) },
    options.includeSensitive
      ? {}
      : {
        projection: {
          passwordHash: 0,
          "tokens.access.token": 0,
          "tokens.refresh.token": 0
        }
      }
  );
};

const findByPhone = async (phone, options = {}) => {
  return buildCollection().findOne(
    { phoneNormalized: normalizePhone(phone) },
    options.includeSensitive
      ? {}
      : {
        projection: {
          passwordHash: 0,
          "tokens.access.token": 0,
          "tokens.refresh.token": 0
        }
      }
  );
};

const findByIdentifier = async (identifier, options = {}) => {
  if (!identifier) return null;
  if (identifier.includes("@")) {
    return findByEmail(identifier, options);
  }
  return buildCollection().findOne(
    {
      $or: [
        { phoneNormalized: normalizePhone(identifier) },
        { phone: identifier }
      ]
    },
    options.includeSensitive
      ? {}
      : {
        projection: {
          passwordHash: 0,
          "tokens.access.token": 0,
          "tokens.refresh.token": 0
        }
      }
  );
};

const updateTokens = async (
  userId,
  { accessToken, accessExpires, refreshToken, refreshExpires }
) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $set: {
        "tokens.access.token": accessToken,
        "tokens.access.expires": accessExpires,
        "tokens.refresh.token": refreshToken,
        "tokens.refresh.expires": refreshExpires,
        updatedAt: new Date()
      }
    }
  );
};

const clearTokens = async (userId) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $set: {
        "tokens.access.token": "",
        "tokens.refresh.token": "",
        updatedAt: new Date()
      }
    }
  );
};

const updateProfile = async (userId, payload) => {
  const $set = {
    updatedAt: new Date()
  };

  if (payload.name !== undefined) $set.name = payload.name;
  if (payload.avatarUrl !== undefined) $set.avatarUrl = payload.avatarUrl;
  if (payload.preferences !== undefined) $set.preferences = payload.preferences;
  if (payload.phone !== undefined) {
    $set.phone = payload.phone;
    $set.phoneNormalized = normalizePhone(payload.phone);
  }

  return buildCollection().findOneAndUpdate(
    { _id: new ObjectId(String(userId)) },
    {
      $set
    },
    {
      returnDocument: "after",
      projection: {
        passwordHash: 0,
        "tokens.access.token": 0,
        "tokens.refresh.token": 0
      }
    }
  );
};

const trackLogin = async (userId) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $set: {
        lastLoginAt: new Date(),
        updatedAt: new Date()
      }
    }
  );
};

const updatePassword = async (userId, passwordHash) => {
  const now = new Date();
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $set: {
        passwordHash,
        "security.lastPasswordChangedAt": now,
        updatedAt: now
      }
    }
  );
};

const markEmailVerified = async (userId) => {
  const now = new Date();
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $set: {
        emailVerified: true,
        updatedAt: now
      }
    }
  );
};

const addAddress = async (userId, addressPayload) => {
  const now = new Date();
  const addressId = new ObjectId();
  const address = {
    _id: addressId,
    label: addressPayload.label,
    recipientName: addressPayload.recipientName,
    phone: addressPayload.phone,
    street: addressPayload.street,
    ward: addressPayload.ward || "",
    district: addressPayload.district || "",
    city: addressPayload.city,
    note: addressPayload.note || "",
    isDefault: Boolean(addressPayload.isDefault),
    createdAt: now,
    updatedAt: now
  };

  try {
    // Kiểm tra user tồn tại trước
    const userObjectId = new ObjectId(String(userId));
    const userExists = await buildCollection().findOne(
      { _id: userObjectId },
      { projection: { _id: 1 } }
    );
    
    if (!userExists) {
      console.error(`❌ User ${userId} (${userObjectId}) does not exist in database`);
      return null;
    }

    console.log(`✅ User ${userId} exists, proceeding to add address...`);

    // Thêm address vào DB bằng updateOne (đơn giản hơn, không cần return document)
    const updateResult = await buildCollection().updateOne(
      { _id: userObjectId },
      {
        $push: {
          addresses: address
        },
        $set: {
          updatedAt: now
        }
      }
    );

    // Debug: log update result
    console.log(`Update result:`, {
      acknowledged: updateResult?.acknowledged,
      matchedCount: updateResult?.matchedCount,
      modifiedCount: updateResult?.modifiedCount
    });

    // Nếu không match hoặc không modified, return null
    if (!updateResult.acknowledged || updateResult.matchedCount === 0) {
      console.error(`❌ Could not add address for user ${userId} - update failed`);
      console.error(`Update result:`, JSON.stringify(updateResult, null, 2));
      return null;
    }

    // Nếu modifiedCount = 0, có thể address đã tồn tại hoặc có vấn đề
    if (updateResult.modifiedCount === 0) {
      console.warn(`⚠️  Update acknowledged but no document was modified for user ${userId}`);
      // Vẫn tiếp tục vì có thể address đã được thêm vào (idempotent)
    }

    // Lấy user sau khi update để check defaultAddressId
    const updatedUser = await buildCollection().findOne(
      { _id: userObjectId },
      { projection: { defaultAddressId: 1 } }
    );

    // Address đã được thêm vào DB thành công
    // Bây giờ set default address nếu cần (wrap trong try-catch để không fail nếu có lỗi)
    // QUAN TRỌNG: Vì address đã được thêm vào DB rồi, nên LUÔN return address dù setDefault fail
    const shouldSetDefault = address.isDefault || !updatedUser?.defaultAddressId;
    
    if (shouldSetDefault) {
      try {
        // Sử dụng setDefaultAddress function đã có
        const defaultResult = await setDefaultAddress(userId, addressId.toString());
        if (defaultResult) {
          address.isDefault = true;
          console.log(`✅ Set default address ${addressId.toString()} successfully`);
        } else {
          // Nếu setDefaultAddress return null, có thể address vừa thêm chưa được index
          // Không sao, address vẫn được thêm vào DB rồi
          console.warn(
            `⚠️  Could not set default address ${addressId.toString()} immediately. ` +
            "Address was added but may need to be set as default manually."
          );
        }
      } catch (error) {
        // Log error nhưng VẪN return address vì đã được thêm vào DB
        console.warn(
          `⚠️  Failed to set default address ${addressId.toString()}, but address was added:`,
          error.message
        );
      }
    }

    // QUAN TRỌNG: Luôn return address nếu đã thêm vào DB thành công
    // Không throw error ở đây vì address đã được lưu
    console.log(`✅ Address ${addressId.toString()} added successfully for user ${userId}`);
    return address;
  } catch (error) {
    // Nếu có lỗi khi thêm address vào DB, throw error
    console.error(`❌ Error adding address to DB for user ${userId}:`, error);
    throw error;
  }
};

const updateAddress = async (userId, addressId, payload) => {
  const now = new Date();
  const fields = {};
  if (payload.label !== undefined) fields["addresses.$.label"] = payload.label;
  if (payload.recipientName !== undefined)
    fields["addresses.$.recipientName"] = payload.recipientName;
  if (payload.phone !== undefined) fields["addresses.$.phone"] = payload.phone;
  if (payload.street !== undefined)
    fields["addresses.$.street"] = payload.street;
  if (payload.ward !== undefined) fields["addresses.$.ward"] = payload.ward;
  if (payload.district !== undefined)
    fields["addresses.$.district"] = payload.district;
  if (payload.city !== undefined) fields["addresses.$.city"] = payload.city;
  if (payload.note !== undefined) fields["addresses.$.note"] = payload.note;
  if (payload.isDefault !== undefined)
    fields["addresses.$.isDefault"] = Boolean(payload.isDefault);
  fields["addresses.$.updatedAt"] = now;

  const result = await buildCollection().findOneAndUpdate(
    {
      _id: new ObjectId(String(userId)),
      "addresses._id": new ObjectId(String(addressId))
    },
    {
      $set: fields
    },
    {
      returnDocument: "after",
      projection: {
        addresses: 1,
        defaultAddressId: 1
      }
    }
  );

  if (!result.value) return null;

  if (payload.isDefault === true) {
    await setDefaultAddress(userId, addressId);
  }

  return result.value.addresses.find((address) =>
    address._id.equals(new ObjectId(String(addressId)))
  );
};

const removeAddress = async (userId, addressId) => {
  const addressObjectId = new ObjectId(String(addressId));

  const user = await buildCollection().findOne(
    {
      _id: new ObjectId(String(userId)),
      "addresses._id": addressObjectId
    },
    {
      projection: {
        addresses: 1,
        defaultAddressId: 1
      }
    }
  );

  if (!user) return { deletedCount: 0 };

  const wasDefault =
    user.defaultAddressId && user.defaultAddressId.equals(addressObjectId);

  const result = await buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $pull: { addresses: { _id: addressObjectId } },
      $set: { updatedAt: new Date() }
    }
  );

  if (result.modifiedCount > 0 && wasDefault) {
    const nextAddress = await buildCollection().findOne(
      { _id: new ObjectId(String(userId)) },
      {
        projection: {
          addresses: { $slice: 1 }
        }
      }
    );
    const nextDefault = nextAddress?.addresses?.[0]?._id || null;
    if (nextDefault) {
      await setDefaultAddress(userId, nextDefault.toString());
    } else {
      await buildCollection().updateOne(
        { _id: new ObjectId(String(userId)) },
        {
          $set: {
            defaultAddressId: null,
            updatedAt: new Date()
          }
        }
      );
    }
  }

  return result;
};

const setDefaultAddress = async (userId, addressId) => {
  const addressObjectId = new ObjectId(String(addressId));
  const now = new Date();

  const result = await buildCollection().updateOne(
    {
      _id: new ObjectId(String(userId)),
      "addresses._id": addressObjectId
    },
    {
      $set: {
        defaultAddressId: addressObjectId,
        "addresses.$[selected].isDefault": true,
        "addresses.$[others].isDefault": false,
        updatedAt: now
      }
    },
    {
      arrayFilters: [
        { "selected._id": addressObjectId },
        { "others._id": { $ne: addressObjectId } }
      ]
    }
  );

  return result.matchedCount > 0 ? addressObjectId : null;
};

const updateManagedRestaurants = async (
  userId,
  restaurantIds = [],
  options = {}
) => {
  const now = new Date();
  const mode = options.mode || "replace";
  const userObjectId = new ObjectId(String(userId));
  const uniqueIds = [
    ...new Set(restaurantIds.map((id) => String(id)))
  ].map((id) => new ObjectId(id));

  let updateDoc = {};

  if (mode === "append") {
    if (!uniqueIds.length) {
      return buildCollection().findOne({ _id: userObjectId });
    }

    updateDoc = {
      $addToSet: {
        managedRestaurants: { $each: uniqueIds }
      },
      $set: {
        role: "vendor",
        updatedAt: now
      }
    };
  } else if (mode === "remove") {
    updateDoc = {
      $pull: {
        managedRestaurants: { $in: uniqueIds }
      },
      $set: {
        updatedAt: now
      }
    };
  } else {
    updateDoc = {
      $set: {
        managedRestaurants: uniqueIds,
        role: uniqueIds.length ? "vendor" : "user",
        updatedAt: now
      }
    };
  }

  const result = await buildCollection().findOneAndUpdate(
    { _id: userObjectId },
    updateDoc,
    {
      returnDocument: "after"
    }
  );

  if (!result.value) return null;

  if (mode === "remove") {
    const hasRestaurants = result.value.managedRestaurants?.length > 0;
    const expectedRole = hasRestaurants ? "vendor" : "user";
    if (result.value.role !== expectedRole) {
      await buildCollection().updateOne(
        { _id: userObjectId },
        {
          $set: {
            role: expectedRole,
            updatedAt: new Date()
          }
        }
      );
      result.value.role = expectedRole;
    }
  }

  return result.value;
};

const listAddresses = async (userId) => {
  const user = await buildCollection().findOne(
    { _id: new ObjectId(String(userId)) },
    {
      projection: {
        addresses: 1,
        defaultAddressId: 1
      }
    }
  );

  return user ? user.addresses || [] : [];
};

const incrementOrderMetrics = async (userId, { total, orderedAt }) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $inc: {
        "metrics.totalOrders": 1,
        "metrics.lifetimeSpend": total
      },
      $set: {
        "metrics.lastOrderAt": orderedAt,
        updatedAt: new Date()
      }
    }
  );
};

const incrementReviewMetrics = async (userId) => {
  return buildCollection().updateOne(
    { _id: new ObjectId(String(userId)) },
    {
      $inc: {
        "metrics.totalReviews": 1
      },
      $set: {
        updatedAt: new Date()
      }
    }
  );
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const sanitized = { ...user };
  delete sanitized.passwordHash;
  delete sanitized.tokens;
  delete sanitized.emailNormalized;
  delete sanitized.phoneNormalized;
  return sanitized;
};

const deleteUser = async (userId) => {
  const result = await buildCollection().deleteOne({
    _id: new ObjectId(String(userId))
  });
  return result.deletedCount > 0;
};

export const userModel = {
  createUser,
  findById,
  findByEmail,
  findByPhone,
  deleteUser,
  findByIdentifier,
  updateTokens,
  clearTokens,
  updateProfile,
  addAddress,
  updateAddress,
  removeAddress,
  setDefaultAddress,
  listAddresses,
  updateManagedRestaurants,
  trackLogin,
  incrementOrderMetrics,
  incrementReviewMetrics,
  sanitizeUser,
  updatePassword,
  markEmailVerified
};

