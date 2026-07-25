import Resource from "../models/resource.model.js";

// Register a new hospital
export const registerResource = async (req, res) => {
    try {
        const { ambulances, bedsCapacity, staffAvailable, ventilators, medicalKits, lastUpdated } = req.body;

        if (
            ambulances === undefined || bedsCapacity === undefined ||
            staffAvailable === undefined || ventilators === undefined ||
            medicalKits === undefined
        ) {
            return res.status(400).json({ message: "All required fields must be provided" });
        }

        const newResource = new Resource({
            ambulances,
            bedsCapacity,
            staffAvailable,
            ventilators,
            medicalKits,
            lastUpdated: lastUpdated ? new Date(lastUpdated) : new Date()
        });

        await newResource.save();
        res.status(201).json({ message: "Resource added successfully", resource: newResource });
    } catch (error) {
        console.error("Error in resource registration:", error.message);
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: "Invalid resource data" });
        }
        res.status(500).json({ message: "Internal Server Error" });
    }
};

export const getResource = async (req, res) => {
    try {
        const resource=await Resource.find({});
        if(resource)
            res.status(200).json({ resources: resource });
    } catch (error) {
        res.status(500).json({ message: "Error fetching resource" });
    }
};
