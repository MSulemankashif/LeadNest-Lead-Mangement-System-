const asyncHandler = require("express-async-handler");
const Property = require("../models/Property");
const Lead = require("../models/Lead");
const Activity = require("../models/Activity");

// @desc    List properties with filters
// @route   GET /api/properties?status=&type=&city=&search=
exports.getProperties = asyncHandler(async (req, res) => {
  const { status, type, city, search } = req.query;
  const filter = { agency: req.user.agency, isArchived: false };
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (city) filter.city = new RegExp(city, "i");
  if (search) {
    filter.$or = [{ title: new RegExp(search, "i") }, { address: new RegExp(search, "i") }];
  }

  const properties = await Property.find(filter).populate("assignedTo", "name").sort({ updatedAt: -1 });
  res.status(200).json({ success: true, properties });
});

// @desc    Get one property + interested leads
// @route   GET /api/properties/:id
exports.getProperty = asyncHandler(async (req, res) => {
  const property = await Property.findOne({ _id: req.params.id, agency: req.user.agency }).populate(
    "assignedTo",
    "name"
  );
  if (!property) {
    res.status(404);
    throw new Error("Property not found.");
  }

  const interestedLeads = await Lead.find({
    agency: req.user.agency,
    interestedProperties: property._id,
    isArchived: false,
  }).select("name phone email stage");

  res.status(200).json({ success: true, property, interestedLeads });
});

// @desc    Create property
// @route   POST /api/properties
exports.createProperty = asyncHandler(async (req, res) => {
  const { title, type, price, address, city, bedrooms, bathrooms, areaSqft, description, images, assignedTo } =
    req.body;

  if (!title || price === undefined) {
    res.status(400);
    throw new Error("Title and price are required.");
  }

  const property = await Property.create({
    agency: req.user.agency,
    title,
    type,
    price,
    address,
    city,
    bedrooms,
    bathrooms,
    areaSqft,
    description,
    images: Array.isArray(images) ? images.filter(Boolean) : [],
    assignedTo: assignedTo || null,
    createdBy: req.user._id,
  });

  res.status(201).json({ success: true, message: "Property added.", property });
});

// @desc    Update property
// @route   PATCH /api/properties/:id
exports.updateProperty = asyncHandler(async (req, res) => {
  const allowed = [
    "title", "type", "status", "price", "address", "city",
    "bedrooms", "bathrooms", "areaSqft", "description", "images", "assignedTo",
  ];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const property = await Property.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    updates,
    { new: true, runValidators: true }
  );

  if (!property) {
    res.status(404);
    throw new Error("Property not found.");
  }

  res.status(200).json({ success: true, message: "Property updated.", property });
});

// @desc    Archive property
// @route   DELETE /api/properties/:id
exports.archiveProperty = asyncHandler(async (req, res) => {
  const property = await Property.findOneAndUpdate(
    { _id: req.params.id, agency: req.user.agency },
    { isArchived: true },
    { new: true }
  );
  if (!property) {
    res.status(404);
    throw new Error("Property not found.");
  }
  res.status(200).json({ success: true, message: "Property archived." });
});

// @desc    Link a lead to this property (mark interest)
// @route   POST /api/properties/:id/link-lead
exports.linkLead = asyncHandler(async (req, res) => {
  const { leadId } = req.body;

  const property = await Property.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!property) {
    res.status(404);
    throw new Error("Property not found.");
  }

  const lead = await Lead.findOne({ _id: leadId, agency: req.user.agency });
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  if (!lead.interestedProperties.some((p) => p.toString() === property._id.toString())) {
    lead.interestedProperties.push(property._id);
    await lead.save();

    await Activity.create({
      agency: req.user.agency,
      lead: lead._id,
      type: "note",
      content: `Linked to property "${property.title}".`,
      actor: req.user._id,
    });
  }

  res.status(200).json({ success: true, message: `${lead.name} linked to this property.` });
});

// @desc    Unlink a lead from this property
// @route   POST /api/properties/:id/unlink-lead
exports.unlinkLead = asyncHandler(async (req, res) => {
  const { leadId } = req.body;

  const lead = await Lead.findOneAndUpdate(
    { _id: leadId, agency: req.user.agency },
    { $pull: { interestedProperties: req.params.id } },
    { new: true }
  );
  if (!lead) {
    res.status(404);
    throw new Error("Lead not found.");
  }

  res.status(200).json({ success: true, message: "Lead unlinked." });
});
