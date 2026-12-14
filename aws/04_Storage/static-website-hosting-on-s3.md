# Static Website Hosting on S3

STATIC HOSTING ON AWS

➢Step 1 : search on google aws

![Static Website Hosting on S3 — figure 1](./images/static-website-hosting-on-s3-01.jpg)

➢Step 2 , search s3 -> simple storage services

![Static Website Hosting on S3 — figure 2](./images/static-website-hosting-on-s3-02.png)

➢Step 3 , Now we have to create our Bucket

![Static Website Hosting on S3 — figure 3](./images/static-website-hosting-on-s3-03.jpg)

➢Step 4 , Enter bucket name , must be globally

unique

![Static Website Hosting on S3 — figure 4](./images/static-website-hosting-on-s3-04.jpg)

➢Step 5 Congratulations our bucket is created

![Static Website Hosting on S3 — figure 5](./images/static-website-hosting-on-s3-05.png)

➢Step 6 upload our file

![Static Website Hosting on S3 — figure 6](./images/static-website-hosting-on-s3-06.png)

➢Upload our static file

![Static Website Hosting on S3 — figure 7](./images/static-website-hosting-on-s3-07.png)

![Static Website Hosting on S3 — figure 8](./images/static-website-hosting-on-s3-08.png)

➢Step 7 , go to permission

![Static Website Hosting on S3 — figure 9](./images/static-website-hosting-on-s3-09.png)

Go to policy generators

![Static Website Hosting on S3 — figure 10](./images/static-website-hosting-on-s3-10.png)

![Static Website Hosting on S3 — figure 11](./images/static-website-hosting-on-s3-11.png)

We have to disables the block public

![Static Website Hosting on S3 — figure 12](./images/static-website-hosting-on-s3-12.jpg)

We have to add in policy / \* in Resource

![Static Website Hosting on S3 — figure 13](./images/static-website-hosting-on-s3-13.png)

Now go back and paste the url

![Static Website Hosting on S3 — figure 14](./images/static-website-hosting-on-s3-14.png)

Congratulations you do it

![Static Website Hosting on S3 — figure 15](./images/static-website-hosting-on-s3-15.png)

## Next step: add HTTPS and a CDN

S3 website hosting has no HTTPS on a custom domain and needs a public bucket. Put [CloudFront](../05_Networking/cloudfront.md) in front of the bucket for HTTPS, a private bucket and faster global delivery.
