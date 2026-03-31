import boto3
import json
import os
from botocore.exceptions import ClientError


class BedrockClient:
    def __init__(self):
        self.client = boto3.client(
            service_name='bedrock-runtime',
            region_name='us-east-1'
        )
        
        # OLD (doesn't work):
        # self.model_id = "meta.llama3-1-70b-instruct-v1:0"
        
        # NEW (use inference profile):
        self.model_id = "us.meta.llama3-1-70b-instruct-v1:0"  # ✅ Note the "us." prefix
    
    def generate(self, prompt: str) -> str:
        try:
            body = json.dumps({
                "prompt": prompt,
                "max_gen_len": 512,
                "temperature": 0.7,
                "top_p": 0.9
            })
            
            response = self.client.invoke_model(
                modelId=self.model_id,
                body=body,
                contentType="application/json",
                accept="application/json"
            )
            
            result = json.loads(response['body'].read())
            return result['generation']
            
        except ClientError as e:
            return f"Error: {str(e)}"
