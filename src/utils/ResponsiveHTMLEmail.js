export const responseEmail = (name, subject, code, remind) => `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title></title>
    <link href="https://fonts.googleapis.com/css?family=Lato:300,400,700" rel="stylesheet">
    <style>
        /* CSS Reset and styles go here */
        .text {
            text-align: center; /* Căn giữa nội dung */
            margin: 0; /* Đảm bảo không có khoảng cách xung quanh */
            padding: 0; /* Đảm bảo không có khoảng cách xung quanh */
        }
    </style>
</head>
<body width="100%" style="margin: 0; padding: 0 !important; background-color: #f1f1f1;">
    <center style="width: 100%; background-color: #f1f1f1;">
        <div style="max-width: 600px; margin: 0 auto;" class="email-container">
            <table align="center" role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                <tr>
                    <td valign="middle" class="hero bg_white" style="padding: 3em 0 2em 0;">
                        <img src="https://drive.google.com/uc?export=view&id=16TQcJpbl9gox3Sq2ZLPsI0gXbgQaUdQh" alt="" style="width: 100px; max-width: 200px; height: auto; margin: auto; display: block;">
                    </td>
                </tr>
                <tr>
                    <td valign="middle" class="hero bg_white">
                        <table width="100%">
                            <tr>
                                <td>
                                    <div class="text">
                                        <h2>${subject}</h2>
                                        <p>Hi ${name},</p>
                                        <p>Your password has been successfully reset. Here is your new password:</p>
                                        <p><strong>${code}</strong></p>
                                        <p>${remind}</p>
                                    </div>
                                </td>
                            </tr>
                        </table>
                    </td>
                </tr>
            </table>
        </div>
    </center>
</body>
</html>
  `;
