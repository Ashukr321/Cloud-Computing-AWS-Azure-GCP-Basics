export const site = {
    name: process.env.NEXT_PUBLIC_APP_NAME ?? "Cloud Computing Basics",
    shortName: "CloudBasics",
    description:
        "Beginner-friendly notes on AWS, Azure, GCP, DigitalOcean and Cloudflare: EC2, S3, IAM, Lambda, Route 53 and more.",
    url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    accent: "#FF9900",
    keywords: [
        "AWS",
        "cloud computing",
        "EC2",
        "S3",
        "IAM",
        "Lambda",
        "Route 53",
        "DevOps",
        "notes",
    ],
};
