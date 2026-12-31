import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ImageReadError } from "../errors";

// Anyone with the link can open the image, so it must die quickly.
// It still has to outlive every retry of the upload that uses it.
const LINK_LIFETIME_SECONDS = 5 * 60;

export function buildS3Client(client: S3Client, bucket: string) {
  return {
    getObject: async (key: string): Promise<Buffer> => {
      try {
        const response = await client.send(
          new GetObjectCommand({ Bucket: bucket, Key: key }),
        );

        if (!response.Body) {
          throw new ImageReadError(`Failed to read image ${key} from S3`);
        }

        const bytes = await response.Body.transformToByteArray();
        return Buffer.from(bytes);
      } catch (err) {
        if (err instanceof ImageReadError) throw err;

        throw new ImageReadError(
          `Failed to read image ${key} from S3: ${err instanceof Error ? err.name : "unknown"}`,
          err,
        );
      }
    },

    // For platforms that download the image themselves. Signing never contacts
    // S3, so a missing image only shows up when the platform opens the link.
    createTemporaryLink: (key: string): Promise<string> =>
      getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
        expiresIn: LINK_LIFETIME_SECONDS,
      }),
  };
}
