import React, { useState } from 'react'
import PropTypes from 'prop-types'
import {
  Button,
  Dialog,
  DialogTrigger,
  Content,
  Heading,
  Text,
  ProgressCircle,
  Divider,
  View,
  Well,
  ButtonGroup,
  Flex,
  TextField
} from '@adobe/react-spectrum'
import UploadToCloud from '@spectrum-icons/workflow/UploadToCloud'
import actions from '../config.json'
import actionWebInvoke from '../utils'

function FileUpload(props) {
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadPath, setUploadPath] = useState(props.currentPath || '/')

  const handleFileChange = (event) => {
    const file = event.target.files[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleUpload = async (event, closeDialog) => {
    const selectedFile = event.target.files[0]
    if (!selectedFile) return

    setUploading(true)
    setUploadProgress(0)

    try {
      // First get a signed URL for upload
      const headers = {}
      const params = {
        owNamespace: props.owCreds.namespace,
        owAuth: props.owCreds.auth,
        path: uploadPath.endsWith('/') ? uploadPath + selectedFile.name : uploadPath + '/' + selectedFile.name,
        permissions: 'rwd'
      }
      
      if (props.ims?.token) {
        headers.authorization = `Bearer ${props.ims.token}`
      }
      if (props.ims?.org) {
        headers['x-gw-ims-org-id'] = props.ims.org
      }

      // Get signed URL    
      const signedUrlResponse = await actionWebInvoke(actions['files-explorer/file-gen-url'], headers, params)
      const signedUrl = signedUrlResponse.preSignUrl
      // const signedUrl = 'https://firefly.azureedge.net/573a72b6a1fc32a9ee3179628e28ab1b-public/public/pdps/products/abominable-hoodie/mh09'
      console.log('Signed URL:', signedUrl)

      // Upload file directly to signed URL
      const uploadResponse = await fetch(signedUrl, {
        method: 'PUT',
        body: selectedFile,
        headers: {
          'Content-Type': selectedFile.type || 'application/octet-stream'
        }
      })

      if (!uploadResponse.ok) {
        throw new Error('Upload failed')
      }

      setUploadProgress(100)
      
      // Reset state after successful upload
      setTimeout(() => {
        setUploading(false)
        setSelectedFile(null)
        setUploadProgress(0)
        if (props.onUploadComplete) {
          props.onUploadComplete()
        }
        closeDialog() // Close the dialog after successful upload
      }, 1000)

    } catch (error) {
      console.error('Upload failed:', error)
      setUploading(false)
      setUploadProgress(0)
    }
  }

  return (
    <DialogTrigger>
      <Button variant="primary">
        <UploadToCloud size="S" />
        <span>Upload File</span>
      </Button>
      {(close) => (
        <Dialog>
          <Heading>Upload File</Heading>
          <Divider />
          <Content>
            <Flex direction="column" gap="size-200">
              <TextField
                label="Upload Path"
                value={uploadPath}
                onChange={setUploadPath}
                width="100%"
              />
              <input
                type="file"
                onChange={(e) => handleUpload(e, close)}
                style={{ display: 'none' }}
                id="file-upload"
              />
              <Button
                variant="primary"
                onPress={() => document.getElementById('file-upload').click()}
                isDisabled={uploading}
              >
                {uploading ? (
                  <ProgressCircle size="S" isIndeterminate />
                ) : (
                  <UploadToCloud size="S" />
                )}
                <Text>Select File</Text>
              </Button>
              {selectedFile && (
                <Well>
                  <Flex direction="column" gap="size-100">
                    <Text><strong>Selected File:</strong> {selectedFile.name}</Text>
                    <Text><strong>Size:</strong> {Math.round(selectedFile.size / 1024)} KB</Text>
                    <Text><strong>Type:</strong> {selectedFile.type || 'Unknown'}</Text>
                  </Flex>
                </Well>
              )}
              {uploading && (
                <Well>
                  <Flex direction="column" gap="size-100">
                    <Text><strong>Upload Progress:</strong> {uploadProgress}%</Text>
                    <ProgressCircle
                      value={uploadProgress}
                      size="L"
                    />
                  </Flex>
                </Well>
              )}
            </Flex>
          </Content>
          <ButtonGroup>
            <Button variant="secondary" onPress={close}>
              Cancel
            </Button>
            {selectedFile && !uploading && (
              <Button
                variant="primary"
                onPress={() => {
                  document.getElementById('file-upload').click()
                }}
              >
                Upload
              </Button>
            )}
          </ButtonGroup>
        </Dialog>
      )}
    </DialogTrigger>
  )
}

FileUpload.propTypes = {
  ims: PropTypes.object,
  owCreds: PropTypes.object,
  actionWebInvoke: PropTypes.func,
  onUploadComplete: PropTypes.func,
  currentPath: PropTypes.string
}

export default FileUpload 